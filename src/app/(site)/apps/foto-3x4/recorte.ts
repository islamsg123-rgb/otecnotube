"use client";

import type { Rosto } from "@/lib/foto3x4";

/**
 * Tira o fundo e acha o rosto, tudo no navegador (MediaPipe, do Google).
 * Os arquivos do modelo vêm de CDN e ficam no cache do navegador; a foto não é enviada a lugar nenhum.
 */
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const MODELO_FUNDO = "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite";
const MODELO_ROSTO = "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite";

export interface ResultadoRecorte {
  semFundo: HTMLCanvasElement | null;
  rosto: Rosto | null;
}

export async function recortar(img: HTMLCanvasElement): Promise<ResultadoRecorte> {
  const { FilesetResolver, ImageSegmenter, FaceDetector } = await import("@mediapipe/tasks-vision");
  const arquivos = await FilesetResolver.forVisionTasks(WASM);

  // 1) Máscara da pessoa (cabelo, rosto, corpo, roupa)
  let alfa: Float32Array | null = null;
  let mw = 0;
  let mh = 0;
  try {
    const seg = await ImageSegmenter.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: MODELO_FUNDO, delegate: "CPU" },
      runningMode: "IMAGE",
      outputCategoryMask: false,
      outputConfidenceMasks: true,
    });
    seg.segment(img, (r) => {
      const fundo = r.confidenceMasks?.[0];
      if (!fundo) return;
      mw = fundo.width;
      mh = fundo.height;
      const conf = fundo.getAsFloat32Array();
      alfa = new Float32Array(conf.length);
      for (let i = 0; i < conf.length; i++) {
        // Endurece a borda um pouco para não ficar "fantasma" em volta.
        const a = (1 - conf[i] - 0.25) / 0.5;
        alfa[i] = a < 0 ? 0 : a > 1 ? 1 : a;
      }
    });
    seg.close();
  } catch (e) {
    console.warn("recorte: fundo", e);
  }

  // 2) Rosto
  let caixa: { x: number; y: number; w: number; h: number } | null = null;
  try {
    const det = await FaceDetector.createFromOptions(arquivos, {
      baseOptions: { modelAssetPath: MODELO_ROSTO, delegate: "CPU" },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.5,
    });
    const r = det.detect(img);
    const maior = r.detections
      .map((d) => d.boundingBox)
      .filter(Boolean)
      .sort((a, b) => b!.width * b!.height - a!.width * a!.height)[0];
    if (maior) caixa = { x: maior.originX, y: maior.originY, w: maior.width, h: maior.height };
    det.close();
  } catch (e) {
    console.warn("recorte: rosto", e);
  }

  const W = img.width;
  const H = img.height;
  let semFundo: HTMLCanvasElement | null = null;
  const mascara = alfa as Float32Array | null;
  if (mascara && mw && mh) {
    // Máscara no tamanho da foto
    const m = document.createElement("canvas");
    m.width = mw;
    m.height = mh;
    const mctx = m.getContext("2d")!;
    const dados = mctx.createImageData(mw, mh);
    for (let i = 0; i < mascara.length; i++) dados.data[i * 4 + 3] = Math.round(mascara[i] * 255);
    mctx.putImageData(dados, 0, 0);

    semFundo = document.createElement("canvas");
    semFundo.width = W;
    semFundo.height = H;
    const sctx = semFundo.getContext("2d")!;
    sctx.drawImage(img, 0, 0);
    sctx.globalCompositeOperation = "destination-in";
    sctx.imageSmoothingQuality = "high";
    sctx.drawImage(m, 0, 0, W, H);
  }

  let rosto: Rosto | null = null;
  if (caixa) {
    const c = caixa;
    const centroX = c.x + c.w / 2;
    // A caixa do detector vai mais ou menos da testa até o queixo.
    const queixo = c.y + c.h * 1.02;
    let topoCabeca = c.y - c.h * 0.45;
    // Com a máscara, procura o topo do cabelo de verdade acima do rosto.
    if (mascara && mw && mh) {
      const sx = mw / W;
      const sy = mh / H;
      const x1 = Math.max(0, Math.floor((c.x + c.w * 0.25) * sx));
      const x2 = Math.min(mw - 1, Math.ceil((c.x + c.w * 0.75) * sx));
      const limite = Math.max(0, Math.floor((c.y - c.h * 1.2) * sy));
      const inicio = Math.floor(c.y * sy);
      let achou = -1;
      for (let y = limite; y <= inicio && achou < 0; y++) {
        let n = 0;
        for (let x = x1; x <= x2; x++) if (mascara[y * mw + x] > 0.5) n++;
        if (n > (x2 - x1 + 1) * 0.2) achou = y;
      }
      if (achou >= 0) topoCabeca = achou / sy;
    }
    rosto = { centroX, topoCabeca: Math.max(0, topoCabeca), queixo };
  }

  return { semFundo, rosto };
}
