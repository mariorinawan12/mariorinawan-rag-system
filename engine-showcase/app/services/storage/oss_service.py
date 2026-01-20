"""
OSS Service - Object Storage Service (MinIO/Cloudflare R2) (SHOWCASE)
======================================================================

ARCHITECTURE:
- Uses boto3 S3 client (compatible with MinIO and Cloudflare R2)
- Stores uploaded PDFs in object storage
- Provides upload and delete operations

CONFIGURATION:
- R2_BUCKET_NAME: Bucket name for storage
- R2_URL: Endpoint URL (MinIO or Cloudflare R2)
- R2_ACCESS_KEY_ID: Access key
- R2_SECRET_ACCESS_KEY: Secret key

OPERATIONS:
- upload_file(): Upload local file to OSS
- delete_file(): Delete file from OSS (rollback/cleanup)

This is a SHOWCASE version - implementation replaced with FLOW descriptions.
"""
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class OSSService:
    """
    Object Storage Service for PDF file management.
    
    Uses boto3 S3 client compatible with:
    - MinIO (self-hosted)
    - Cloudflare R2 (production)
    """
    
    def __init__(self):
        """
        Initialize OSS service with credentials from environment.
        
        FLOW:
        1. Read config from .env:
           - R2_BUCKET_NAME
           - R2_URL (endpoint)
           - R2_ACCESS_KEY_ID
           - R2_SECRET_ACCESS_KEY
        2. Create boto3 S3 client with endpoint_url
        3. Set region_name = "us-east-1" (R2/S3 compatibility)
        """
        pass

    async def upload_file(self, local_file_path: str, target_oss_path: str) -> str:
        """
        Upload local file to OSS with specified path.
        
        FLOW:
        1. Log upload start
        2. Call s3_client.upload_file():
           - local_file_path: Source file
           - bucket_name: Target bucket
           - target_oss_path: Destination path in OSS
           - ExtraArgs: {'ContentType': 'application/pdf'}
        3. IF success:
           - Log success
           - Return target_oss_path
        4. IF error:
           - Log error (FileNotFoundError, NoCredentialsError, etc)
           - Raise exception
        
        Args:
            local_file_path: Path to local file
            target_oss_path: Destination path in OSS (e.g., "pdfs/doc123.pdf")
        
        Returns:
            target_oss_path (OSS path for reference)
        
        Raises:
            FileNotFoundError: Local file not found
            NoCredentialsError: OSS credentials missing
            Exception: Upload failed
        """
        pass

    async def delete_file(self, target_oss_path: str) -> None:
        """
        Delete file from OSS (called during rollback/cleanup).
        
        FLOW:
        1. Log delete start (rollback)
        2. Call s3_client.delete_object():
           - Bucket: bucket_name
           - Key: target_oss_path
        3. IF success:
           - Log success
        4. IF error:
           - Log warning (don't raise - avoid masking original error)
        
        Args:
            target_oss_path: Path in OSS to delete
        
        NOTE: Only logs warnings on failure (doesn't raise exception)
              to avoid masking the original error that triggered rollback.
        """
        pass


# ==================== GLOBAL INSTANCE ====================
oss_service = OSSService()
