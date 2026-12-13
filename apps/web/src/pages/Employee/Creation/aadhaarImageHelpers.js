export const combineFrontBackImages = (frontFile, backFile) => {
  return new Promise((resolve, reject) => {
    if (frontFile.type === "application/pdf" || backFile.type === "application/pdf") {
      reject(new Error("PDF files cannot be combined — please upload front and back as images."));
      return;
    }

    const frontImg = new Image();
    const backImg = new Image();
    let loadedCount = 0;
    let settled = false;

    const cleanup = () => {
      URL.revokeObjectURL(frontImg.src);
      URL.revokeObjectURL(backImg.src);
    };

    const onBothLoaded = () => {
      try {
        const padding = 24;
        const width = Math.max(frontImg.naturalWidth, backImg.naturalWidth);
        const height = frontImg.naturalHeight + backImg.naturalHeight + padding;

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);

        ctx.drawImage(frontImg, 0, 0, frontImg.naturalWidth, frontImg.naturalHeight);
        ctx.drawImage(
          backImg,
          0,
          frontImg.naturalHeight + padding,
          backImg.naturalWidth,
          backImg.naturalHeight,
        );

        canvas.toBlob(
          (blob) => {
            cleanup();
            if (!blob) {
              reject(new Error("Failed to generate combined Aadhaar image"));
              return;
            }
            resolve(new File([blob], "aadhaar-combined.jpg", { type: "image/jpeg" }));
          },
          "image/jpeg",
          0.92,
        );
      } catch (error) {
        cleanup();
        reject(error);
      }
    };

    const onLoad = () => {
      loadedCount += 1;
      if (loadedCount === 2 && !settled) {
        settled = true;
        onBothLoaded();
      }
    };

    const onError = () => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error("Failed to load one of the images for combining"));
      }
    };

    frontImg.onload = onLoad;
    backImg.onload = onLoad;
    frontImg.onerror = onError;
    backImg.onerror = onError;

    frontImg.src = URL.createObjectURL(frontFile);
    backImg.src = URL.createObjectURL(backFile);
  });
};

export const fileToBase64 = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Failed to read Aadhaar photo file"));
    reader.readAsDataURL(file);
  });
};

export const dataURLtoFile = (dataUrl, filename = "aadhaar.jpg") => {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const arr = dataUrl.split(",");
  if (arr.length < 2) return null;
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new File([u8arr], filename, { type: mime });
};

