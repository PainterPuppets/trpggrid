import { CANVAS_CONFIG } from "../constants";

// 判断点击区域类型
export function getClickArea(
  x: number,
  y: number,
  cellId: number,
  canvasConfig: typeof CANVAS_CONFIG
): "image" | "title" | "name" | null {
  // 获取网格区域基础信息
  const {
    padding,
    titleHeight,
    width,
    height,
    gridRows,
    gridCols
  } = canvasConfig;

  // 计算网格区域
  const gridTop = padding + titleHeight;
  const gridWidth = width - padding * 2;
  const gridHeight = height - gridTop - padding;

  // 计算单元格尺寸
  const cellWidth = gridWidth / gridCols;
  const cellHeight = gridHeight / gridRows;

  // 计算当前单元格的行和列
  const row = Math.floor(cellId / gridCols);
  const col = cellId % gridCols;

  // 计算单元格左上角的绝对坐标
  const cellLeft = padding + col * cellWidth;
  const cellTop = gridTop + row * cellHeight;

  // 计算相对于单元格左上角的坐标
  const relX = x - cellLeft;
  const relY = y - cellTop;

  // 检查是否在有效范围内
  if (relX < 0 || relX >= cellWidth || relY < 0 || relY >= cellHeight) {
    return null;
  }

  // 划分单元格内的三个区域
  if (relY < cellHeight * 0.7) {
    return "image";
  } else if (relY < cellHeight * 0.85) {
    return "title";
  } else {
    return "name";
  }
}

/**
 * 计算 object-fit: cover 的源图裁剪区域：保持比例、居中裁掉多余部分
 */
export function getCoverCrop(
  imageWidth: number,
  imageHeight: number,
  targetRatio: number
) {
  const imageRatio = imageWidth / imageHeight;
  const sourceWidth =
    imageRatio > targetRatio ? imageHeight * targetRatio : imageWidth;
  const sourceHeight =
    imageRatio > targetRatio ? imageHeight : imageWidth / targetRatio;

  return {
    sourceX: (imageWidth - sourceWidth) / 2,
    sourceY: (imageHeight - sourceHeight) / 2,
    sourceWidth,
    sourceHeight,
  };
}

// 裁剪图片为3:4的长宽比
export function cropImageToAspectRatio(imageUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      if (!ctx) {
        reject(new Error("无法创建Canvas上下文"));
        return;
      }

      const { sourceX, sourceY, sourceWidth, sourceHeight } = getCoverCrop(
        img.width,
        img.height,
        3 / 4
      );

      // 设置Canvas大小和绘制裁剪后的图片
      canvas.width = sourceWidth;
      canvas.height = sourceHeight;
      ctx.drawImage(
        img,
        sourceX, sourceY, sourceWidth, sourceHeight,
        0, 0, sourceWidth, sourceHeight
      );

      // 转换为DataURL
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = imageUrl;
  });
}

// 预加载图片并返回Promise
export function preloadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}
