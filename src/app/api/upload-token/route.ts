import { NextResponse } from "next/server";
import qiniu from "qiniu";

const accessKey = process.env.QINIU_ACCESS_KEY!;
const secretKey = process.env.QINIU_SECRET_KEY!;
const bucket = process.env.QINIU_BUCKET!;

export async function GET() {
  // Only retain this endpoint during the published mini program's transition.
  if (process.env.LEGACY_QINIU_UPLOADS !== "1") {
    return NextResponse.json(
      { error: "请更新客户端，使用 /api/upload 上传图片" },
      { status: 410, headers: { "Cache-Control": "no-store" } }
    );
  }
  const mac = new qiniu.auth.digest.Mac(accessKey, secretKey);
  const options = {
    scope: bucket,
    expires: 3600, // 1小时有效
  };
  const putPolicy = new qiniu.rs.PutPolicy(options);
  const uploadToken = putPolicy.uploadToken(mac);

  return NextResponse.json({ token: uploadToken }, { headers: { "Cache-Control": "no-store" } });
}
