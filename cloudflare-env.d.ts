declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    JOBTRAIL_ADMIN?: string;
    BUCKET?: R2Bucket;
  }
}
