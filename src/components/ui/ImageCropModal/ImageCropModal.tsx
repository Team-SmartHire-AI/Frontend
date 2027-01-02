import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

export type CropShape = 'square' | 'rectangle';

export interface ImageCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  shape: CropShape;
  mimeType?: string;
  onCancel: () => void;
  onConfirm: (croppedDataUrl: string) => void;
}

interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Size {
  width: number;
  height: number;
}

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

type DragState =
  | {
      mode: 'move';
      startClientX: number;
      startClientY: number;
      startCrop: CropRect;
    }
  | {
      mode: 'resize';
      corner: ResizeCorner;
      startClientX: number;
      startClientY: number;
      startCrop: CropRect;
    };

const MIN_CROP_WIDTH = 48;
const BANNER_ASPECT_RATIO = 3.2;

function getInitialCrop(display: Size, aspectRatio: number): CropRect {
  let width = display.width * 0.8;
  let height = width / aspectRatio;

  if (height > display.height * 0.8) {
    height = display.height * 0.8;
    width = height * aspectRatio;
  }

  return {
    x: (display.width - width) / 2,
    y: (display.height - height) / 2,
    width,
    height,
  };
}

export const ImageCropModal = ({
  isOpen,
  imageSrc,
  shape,
  mimeType = 'image/png',
  onCancel,
  onConfirm,
}: ImageCropModalProps) => {
  const aspectRatio = shape === 'square' ? 1 : BANNER_ASPECT_RATIO;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [displaySize, setDisplaySize] = useState<Size>({
    width: 0,
    height: 0,
  });
  const [crop, setCrop] = useState<CropRect>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  });
  const [dragState, setDragState] = useState<DragState | null>(null);

  const syncImageSize = useCallback(() => {
    const img = imgRef.current;
    if (!img) return;
    const rect = img.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nextSize = { width: rect.width, height: rect.height };
    setDisplaySize(nextSize);
    setCrop(getInitialCrop(nextSize, aspectRatio));
  }, [aspectRatio]);

  useEffect(() => {
    if (!isOpen || !dragState) return;

    const handlePointerMove = (event: PointerEvent) => {
      const dx = event.clientX - dragState.startClientX;
      const dy = event.clientY - dragState.startClientY;
      const { startCrop } = dragState;

      if (dragState.mode === 'move') {
        const nextX = Math.max(
          0,
          Math.min(startCrop.x + dx, displaySize.width - startCrop.width),
        );
        const nextY = Math.max(
          0,
          Math.min(startCrop.y + dy, displaySize.height - startCrop.height),
        );
        setCrop({
          ...startCrop,
          x: nextX,
          y: nextY,
        });
        return;
      }

      const { corner } = dragState;
      const anchorX =
        corner === 'nw' || corner === 'sw'
          ? startCrop.x + startCrop.width
          : startCrop.x;
      const anchorY =
        corner === 'nw' || corner === 'ne'
          ? startCrop.y + startCrop.height
          : startCrop.y;

      const deltaFromWidth = corner === 'ne' || corner === 'se' ? dx : -dx;
      const deltaFromHeight =
        (corner === 'sw' || corner === 'se' ? dy : -dy) * aspectRatio;
      const delta =
        Math.abs(deltaFromWidth) >= Math.abs(deltaFromHeight)
          ? deltaFromWidth
          : deltaFromHeight;

      const maxWidthByX =
        corner === 'ne' || corner === 'se'
          ? displaySize.width - anchorX
          : anchorX;
      const maxHeightByY =
        corner === 'sw' || corner === 'se'
          ? displaySize.height - anchorY
          : anchorY;
      const maxWidth = Math.min(maxWidthByX, maxHeightByY * aspectRatio);

      const clampedWidth = Math.max(
        Math.min(MIN_CROP_WIDTH, maxWidth),
        Math.min(startCrop.width + delta, maxWidth),
      );
      const clampedHeight = clampedWidth / aspectRatio;

      const nextX =
        corner === 'nw' || corner === 'sw' ? anchorX - clampedWidth : anchorX;
      const nextY =
        corner === 'nw' || corner === 'ne' ? anchorY - clampedHeight : anchorY;

      setCrop({
        x: nextX,
        y: nextY,
        width: clampedWidth,
        height: clampedHeight,
      });
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [aspectRatio, displaySize.height, displaySize.width, dragState, isOpen]);

  if (!isOpen) return null;

  const startMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragState({
      mode: 'move',
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCrop: crop,
    });
  };

  const startResize = (
    corner: ResizeCorner,
    event: ReactPointerEvent<HTMLButtonElement>,
  ) => {
    event.preventDefault();
    event.stopPropagation();
    setDragState({
      mode: 'resize',
      corner,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startCrop: crop,
    });
  };

  const handleConfirm = () => {
    const img = imgRef.current;
    if (!img || displaySize.width <= 0 || displaySize.height <= 0) {
      onConfirm(imageSrc);
      return;
    }

    const scaleX = img.naturalWidth / displaySize.width;
    const scaleY = img.naturalHeight / displaySize.height;

    const sx = Math.max(0, crop.x * scaleX);
    const sy = Math.max(0, crop.y * scaleY);
    const sw = Math.max(1, crop.width * scaleX);
    const sh = Math.max(1, crop.height * scaleY);

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sw);
    canvas.height = Math.round(sh);
    const context = canvas.getContext('2d');

    if (!context) {
      onConfirm(imageSrc);
      return;
    }

    context.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
    const outputType = mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    onConfirm(canvas.toDataURL(outputType, 0.92));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101b35]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="crop-modal-title"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#e6eaf3] bg-[#ffffff] shadow-xl">
        <div className="border-b border-[#eef1f7] px-6 py-4">
          <h2
            id="crop-modal-title"
            className="text-lg font-semibold text-[#101b35]"
          >
            Adjust photo
          </h2>
          <p className="mt-1 text-sm text-[#6b7280]">
            Drag the box to adjust the position
          </p>
        </div>

        <div className="flex items-center justify-center bg-[#f6f7fc] p-6">
          <div className="relative inline-block max-w-full select-none overflow-hidden rounded-lg bg-[#101b35]/5">
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              onLoad={syncImageSize}
              draggable={false}
              className="block max-h-[55vh] w-auto max-w-full select-none"
            />

            {displaySize.width > 0 && crop.width > 0 && (
              <div
                data-testid="crop-box"
                onPointerDown={startMove}
                style={{
                  left: `${crop.x}px`,
                  top: `${crop.y}px`,
                  width: `${crop.width}px`,
                  height: `${crop.height}px`,
                  boxShadow: '0 0 0 9999px rgba(16, 27, 53, 0.5)',
                }}
                className="absolute cursor-move border-2 border-[#ffffff]"
              >
                <button
                  type="button"
                  aria-label="Resize top-left"
                  onPointerDown={(e) => startResize('nw', e)}
                  className="absolute -left-1.5 -top-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-xs border border-[#5b46f6] bg-[#ffffff]"
                />
                <button
                  type="button"
                  aria-label="Resize top-right"
                  onPointerDown={(e) => startResize('ne', e)}
                  className="absolute -right-1.5 -top-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-xs border border-[#5b46f6] bg-[#ffffff]"
                />
                <button
                  type="button"
                  aria-label="Resize bottom-left"
                  onPointerDown={(e) => startResize('sw', e)}
                  className="absolute -bottom-1.5 -left-1.5 h-3.5 w-3.5 cursor-nesw-resize rounded-xs border border-[#5b46f6] bg-[#ffffff]"
                />
                <button
                  type="button"
                  aria-label="Resize bottom-right"
                  onPointerDown={(e) => startResize('se', e)}
                  className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 cursor-nwse-resize rounded-xs border border-[#5b46f6] bg-[#ffffff]"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#eef1f7] px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#cbd5e1] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#4b5563] transition-colors hover:bg-[#f8f9fc] hover:text-[#101b35]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-lg bg-[#5b46f6] px-4 py-2 text-sm font-medium text-[#ffffff] transition-colors hover:bg-[#4c38e6]"
          >
            Confirm
          </button>
        </div>
      </div>
    </div>
  );
};
