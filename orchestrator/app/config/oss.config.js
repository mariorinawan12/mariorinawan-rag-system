const { S3Client } = require('@aws-sdk/client-s3');


const s3Client = new S3Client({
    region: process.env.R2_REGION,
    endpoint: process.env.R2_URL,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
    forcePathStyle: true,
})

module.exports = {
    s3Client
};