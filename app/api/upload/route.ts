import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "未选择任何图片文件" }, { status: 400 });
    }

    const uploadDir = path.join(process.cwd(), "public", "images", "uploads");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    const uploaded: { originalName: string; skuHint: string; url: string }[] = [];

    for (const file of files) {
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const ext = path.extname(file.name) || ".jpg";
      const base = path.basename(file.name, ext);
      const safeBase = base.replace(/[^a-zA-Z0-9_-]/g, "_");
      const fileName = `${safeBase}-${Date.now()}${ext}`;
      const filePath = path.join(uploadDir, fileName);

      fs.writeFileSync(filePath, buffer);

      uploaded.push({
        originalName: file.name,
        skuHint: base.trim().toUpperCase(),
        url: `/images/uploads/${fileName}`,
      });
    }

    return NextResponse.json({ uploaded });
  } catch (err) {
    return NextResponse.json(
      { error: `图片上传失败: ${err instanceof Error ? err.message : "未知错误"}` },
      { status: 500 }
    );
  }
}
