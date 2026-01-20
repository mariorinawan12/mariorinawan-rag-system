const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const dbConfig = require('../config/database.config');
const tokenService = require('./token.service');

const pool = new Pool(dbConfig);


async function getDefaultTenantId(dbClient) {
    const res = await dbClient.query('SELECT tenant_id FROM tenants LIMIT 1');
    if (res.rowCount === 0) {
        throw new Error("Konfigurasi Tenant tidak ditemukan di database.");
    }
    return res.rows[0].tenant_id;
}


async function registerWithEmail(userData) {
    const { name, email, password } = userData;
    const client = await pool.connect();
    
    const username = name?.trim() || email.split('@')[0];

    try {
        await client.query('BEGIN');

        const tenantId = await getDefaultTenantId(client);

        const checkRes = await client.query(
            `SELECT 1 FROM users_identities WHERE provider = 'email' AND provider_id = $1`,
            [email]
        );
        if (checkRes.rowCount > 0) throw new Error("Email sudah terdaftar.");

        const hashedPassword = await bcrypt.hash(password, 10);

        const userRes = await client.query(
            `INSERT INTO users (username, email, tenant_id, role)
             VALUES ($1, $2, $3, $4) RETURNING user_id, tenant_id, role`,
            [username, email, tenantId, 'user']
        );
        const newUser = userRes.rows[0];

        await client.query(
            `INSERT INTO users_identities (user_id, provider, provider_id, password_hash)
             VALUES ($1, $2, $3, $4)`,
            [newUser.user_id, 'email', email, hashedPassword]
        );

        await client.query(
            `INSERT INTO user_quotas (user_id, max_queries_per_day, max_pages_per_day, queries_today, pages_today, total_queries_all_time, total_pages_all_time, last_reset_date)
             VALUES ($1, 100, 100, 0, 0, 0, 0, CURRENT_DATE)`,
            [newUser.user_id]
        );

        await client.query('COMMIT');
        
        const tokens = await tokenService.generateTokenPair(newUser);
        return { 
            success: true, 
            userId: newUser.user_id, 
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: { name: username, email: email }
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}


async function loginWithEmail(email, password) {
    const queryText = `
        SELECT u.*, ui.password_hash 
        FROM users u 
        JOIN users_identities ui ON u.user_id = ui.user_id 
        WHERE ui.provider = 'email' AND ui.provider_id = $1;
    `;
    const res = await pool.query(queryText, [email]);
    const user = res.rows[0];

    if (!user) throw new Error("Email atau password salah.");
    if (!user.password_hash) throw new Error("Akun ini terdaftar via Google. Silakan login menggunakan Google.");

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) throw new Error("Email atau password salah.");

    const tokens = await tokenService.generateTokenPair(user);
    return { 
        success: true, 
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: { name: user.username, email: user.email } 
    };
}


async function authenticateWithGoogle(googleData) {
    const { googleId, email, name } = googleData;
    const client = await pool.connect();

    try {
        await client.query('BEGIN');

        const tenantId = await getDefaultTenantId(client);

        const findIdentity = await client.query(
            `SELECT u.* FROM users u 
             JOIN users_identities ui ON u.user_id = ui.user_id 
             WHERE ui.provider = 'google' AND ui.provider_id = $1`,
            [googleId]
        );

        let user = findIdentity.rows[0];

        if (!user) {
            const findUser = await client.query(`SELECT * FROM users WHERE email = $1`, [email]);
            
            if (findUser.rowCount > 0) {
                user = findUser.rows[0];
            } else {
                let username = name || email.split('@')[0];
                const checkUsername = await client.query(
                    `SELECT 1 FROM users WHERE username = $1`, [username]
                );
                
                if (checkUsername.rowCount > 0) {
                    const suffix = Math.random().toString(36).substring(2, 6);
                    username = `${username}_${suffix}`;
                }
                
                const newUserRes = await client.query(
                    `INSERT INTO users (username, email, tenant_id, role)
                     VALUES ($1, $2, $3, $4) RETURNING *`,
                    [username, email, tenantId, 'user']
                );
                user = newUserRes.rows[0];
            }

            await client.query(
                `INSERT INTO users_identities (user_id, provider, provider_id, password_hash)
                 VALUES ($1, $2, $3, $4)`,
                [user.user_id, 'google', googleId, null]
            );
            
            await client.query(
                `INSERT INTO user_quotas (user_id, max_queries_per_day, max_pages_per_day, queries_today, pages_today, total_queries_all_time, total_pages_all_time, last_reset_date)
                 VALUES ($1, 100, 100, 0, 0, 0, 0, CURRENT_DATE)
                 ON CONFLICT (user_id) DO NOTHING`,
                [user.user_id]
            );
        }

        await client.query('COMMIT');
        
        const tokens = await tokenService.generateTokenPair(user);
        return { 
            success: true, 
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            user: { name: user.username, email: user.email } 
        };
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    registerWithEmail,
    loginWithEmail,
    authenticateWithGoogle
};