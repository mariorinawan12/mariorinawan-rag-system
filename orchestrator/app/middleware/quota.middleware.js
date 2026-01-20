const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

/**
 * Middleware to check user daily quota
 * - Auto-resets quota if last_reset_date < today
 * - Blocks request if quota exceeded
 * - Attaches quota info to req.quota for controllers to increment
 */
const checkQuota = async (req, res, next) => {
    console.log('DEBUG checkQuota called for:', req.method, req.path);
    try {
        const userId = req.user?.user_id;  // Fix: use user_id not id
        console.log('DEBUG userId:', userId);
        
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Get or create user quota
        let quotaResult = await pool.query(
            'SELECT * FROM user_quotas WHERE user_id = $1',
            [userId]
        );

        let quota;
        if (quotaResult.rows.length === 0) {
            // Get user email for the quota record
            const userResult = await pool.query(
                'SELECT email FROM users WHERE user_id = $1',
                [userId]
            );
            const userEmail = userResult.rows[0]?.email || null;
            
            // Create default quota for new user
            const createResult = await pool.query(
                `INSERT INTO user_quotas (user_id, email, max_queries_per_day, max_pages_per_day, queries_today, pages_today, last_reset_date)
                 VALUES ($1, $2, 100, 100, 0, 0, CURRENT_DATE)
                 RETURNING *`,
                [userId, userEmail]
            );
            quota = createResult.rows[0];
        } else {
            quota = quotaResult.rows[0];
        }

        // Check if need to reset (new day) - use PostgreSQL date comparison
        const resetCheck = await pool.query(
            `SELECT last_reset_date < CURRENT_DATE AS needs_reset FROM user_quotas WHERE user_id = $1`,
            [userId]
        );

        if (resetCheck.rows[0]?.needs_reset) {
            console.log('Resetting quota for new day');
            // Reset counters for new day
            const resetResult = await pool.query(
                `UPDATE user_quotas 
                 SET queries_today = 0, pages_today = 0, web_searches_today = 0, last_reset_date = CURRENT_DATE, updated_at = NOW()
                 WHERE user_id = $1
                 RETURNING *`,
                [userId]
            );
            quota = resetResult.rows[0];
        }

        // Attach quota to request for controllers to use
        req.quota = quota;

        // Continue to next middleware/controller
        next();
    } catch (error) {
        console.error('Quota middleware error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

/**
 * Middleware to check query quota specifically
 * Uses atomic increment to prevent race conditions
 */
const checkQueryQuota = async (req, res, next) => {
    try {
        const userId = req.user?.user_id;
        
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        // Atomic increment with quota check in single query
        const result = await pool.query(
            `UPDATE user_quotas 
             SET queries_today = queries_today + 1, 
                 total_queries_all_time = total_queries_all_time + 1,
                 updated_at = NOW()
             WHERE user_id = $1 
               AND queries_today < max_queries_per_day
               AND max_queries_per_day > 0
             RETURNING queries_today, max_queries_per_day`,
            [userId]
        );
        
        console.log('🔍 DEBUG atomic increment result:', result.rows[0], 'rowCount:', result.rowCount);
        
        if (result.rowCount === 0) {
            // Either quota exceeded or max = 0
            const quotaCheck = await pool.query(
                'SELECT max_queries_per_day, queries_today FROM user_quotas WHERE user_id = $1',
                [userId]
            );
            
            const quota = quotaCheck.rows[0];
            const errorMsg = quota?.max_queries_per_day === 0 
                ? 'Query access disabled for this account.'
                : 'Daily query limit reached. Please try again tomorrow.';
            
            console.log('Query blocked:', errorMsg, quota);
            
            // For streaming endpoints, return SSE error format
            if (req.path.includes('/stream')) {
                res.setHeader('Content-Type', 'text/event-stream');
                res.setHeader('Cache-Control', 'no-cache');
                res.setHeader('Connection', 'keep-alive');
                res.write(`data: ${JSON.stringify({ type: 'error', data: errorMsg })}\n\n`);
                return res.end();
            }
            
            return res.status(429).json({ error: errorMsg });
        }
        
        console.log('Query allowed and incremented:', result.rows[0]);
        next();
        
    } catch (error) {
        console.error('Quota check error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

/**
 * Middleware to check upload quota specifically
 */
const checkUploadQuota = async (req, res, next) => {
    await checkQuota(req, res, () => {
        console.log('DEBUG checkUploadQuota:', {
            user_id: req.user?.user_id,
            max_pages_per_day: req.quota?.max_pages_per_day,
            pages_today: req.quota?.pages_today
        });
        
        // Block if max quota is 0 (disabled)
        if (req.quota.max_pages_per_day === 0) {
            console.log('Upload blocked: max_pages_per_day = 0');
            return res.status(429).json({ 
                error: 'Upload access disabled for this account.' 
            });
        }
        
        // Block if quota already exceeded
        if (req.quota.pages_today >= req.quota.max_pages_per_day) {
            console.log('Upload blocked: pages quota exceeded');
            return res.status(429).json({ 
                error: 'Daily upload limit reached. Please try again tomorrow.' 
            });
        }
        
        console.log('Upload allowed (will check again after counting pages)');
        next();
    });
};

/**
 * Helper function to increment query count
 */
const incrementQueryCount = async (userId) => {
    console.log('DEBUG incrementQueryCount called for userId:', userId);
    try {
        const result = await pool.query(
            `UPDATE user_quotas 
             SET queries_today = queries_today + 1, 
                 total_queries_all_time = total_queries_all_time + 1,
                 updated_at = NOW()
             WHERE user_id = $1
             RETURNING queries_today, total_queries_all_time`,
            [userId]
        );
        console.log('DEBUG incrementQueryCount result:', result.rows[0]);
        if (result.rowCount === 0) {
            console.log('DEBUG: No rows updated - user_id not found in user_quotas');
        }
    } catch (error) {
        console.error('Failed to increment query count:', error);
    }
};

/**
 * Helper function to increment page count
 */
const incrementPageCount = async (userId, pageCount) => {
    try {
        await pool.query(
            `UPDATE user_quotas 
             SET pages_today = pages_today + $2, 
                 total_pages_all_time = total_pages_all_time + $2,
                 updated_at = NOW()
             WHERE user_id = $1`,
            [userId, pageCount]
        );
    } catch (error) {
        console.error('Failed to increment page count:', error);
    }
};

/**
 * Helper function to check and increment web search count
 * Returns true if allowed, false if quota exceeded
 */
const checkAndIncrementWebSearch = async (userId) => {
    console.log('🔍 DEBUG checkAndIncrementWebSearch called for userId:', userId);
    try {
        // Atomic increment with quota check in single query
        const result = await pool.query(
            `UPDATE user_quotas 
             SET web_searches_today = web_searches_today + 1, 
                 total_web_searches_all_time = total_web_searches_all_time + 1,
                 updated_at = NOW()
             WHERE user_id = $1 
               AND web_searches_today < max_web_searches_per_day
               AND max_web_searches_per_day > 0
             RETURNING web_searches_today, max_web_searches_per_day`,
            [userId]
        );
        
        console.log('🔍 DEBUG web search increment result:', result.rows[0], 'rowCount:', result.rowCount);
        
        if (result.rowCount === 0) {
            // Quota exceeded or disabled
            const quotaCheck = await pool.query(
                'SELECT max_web_searches_per_day, web_searches_today FROM user_quotas WHERE user_id = $1',
                [userId]
            );
            
            const quota = quotaCheck.rows[0];
            console.log('Web search blocked:', quota);
            return false;
        }
        
        console.log('Web search allowed and incremented:', result.rows[0]);
        return true;
        
    } catch (error) {
        console.error('Failed to check/increment web search count:', error);
        return false;
    }
};

/**
 * Helper function to get web search quota info
 */
const getWebSearchQuota = async (userId) => {
    try {
        const result = await pool.query(
            'SELECT web_searches_today, max_web_searches_per_day FROM user_quotas WHERE user_id = $1',
            [userId]
        );
        return result.rows[0] || { web_searches_today: 0, max_web_searches_per_day: 15 };
    } catch (error) {
        console.error('Failed to get web search quota:', error);
        return { web_searches_today: 0, max_web_searches_per_day: 15 };
    }
};

module.exports = {
    checkQuota,
    checkQueryQuota,
    checkUploadQuota,
    incrementQueryCount,
    incrementPageCount,
    checkAndIncrementWebSearch,
    getWebSearchQuota,
};
