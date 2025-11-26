import { GridType, GRID_OPTIONS } from '../types';

export const sliceImage = async (
  imageSrc: string,
  gridType: GridType
): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = imageSrc;

    img.onload = () => {
      const gridConfig = GRID_OPTIONS.find((g) => g.type === gridType);
      if (!gridConfig) {
        reject(new Error('Invalid grid type'));
        return;
      }

      const { rows, cols } = gridConfig;
      const sliceWidth = img.width / cols;
      const sliceHeight = img.height / rows;
      const slices: string[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const canvas = document.createElement('canvas');
          canvas.width = sliceWidth;
          canvas.height = sliceHeight;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Canvas context not available'));
            return;
          }

          // Draw the specific section of the image
          ctx.drawImage(
            img,
            c * sliceWidth, // Source X
            r * sliceHeight, // Source Y
            sliceWidth, // Source Width
            sliceHeight, // Source Height
            0, // Dest X
            0, // Dest Y
            sliceWidth, // Dest Width
            sliceHeight // Dest Height
          );

          slices.push(canvas.toDataURL('image/jpeg', 0.95));
        }
      }
      resolve(slices);
    };

    img.onerror = (err) => reject(err);
  });
};

export const downloadSlice = (dataUrl: string, index: number) => {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `slice_${index + 1}.jpg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
