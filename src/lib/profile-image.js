import { supabase } from "@/lib/supabaseClient";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
const COMPRESSION_TRIGGER_BYTES = 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1280;

function getFileExtension(fileName = "") {
  const parts = String(fileName).split(".");
  return parts.length > 1 ? parts.pop().toLowerCase() : "jpg";
}

function dataUrlToFile(dataUrl, fileName) {
  const [meta, payload] = dataUrl.split(",");
  const match = meta.match(/data:(.*?);base64/);
  const mime = match?.[1] || "image/jpeg";
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return new File([bytes], fileName, { type: mime });
}

function compressImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Could not process image."));
          return;
        }

        context.drawImage(image, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        resolve(dataUrlToFile(dataUrl, "avatar.jpg"));
      };

      image.onerror = () => reject(new Error("Could not process image."));
      image.src = String(reader.result || "");
    };

    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}

async function prepareImageForUpload(file) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return {
      file: null,
      error: new Error("Invalid image type. Use JPG, PNG, or WEBP."),
    };
  }

  let nextFile = file;
  if (file.size > COMPRESSION_TRIGGER_BYTES) {
    try {
      nextFile = await compressImageFile(file);
    } catch (error) {
      return {
        file: null,
        error: new Error("Could not compress image. Please try another file."),
      };
    }
  }

  if (nextFile.size > MAX_UPLOAD_BYTES) {
    return {
      file: null,
      error: new Error("Image is too large. Maximum allowed size is 3MB."),
    };
  }

  return { file: nextFile, error: null };
}

export async function uploadProfileImage({ file, userId }) {
  if (!file || !userId) {
    return { data: null, error: new Error("Missing file or user id.") };
  }

  const { file: preparedFile, error: prepareError } = await prepareImageForUpload(file);
  if (prepareError || !preparedFile) {
    return { data: null, error: prepareError };
  }

  const extension = getFileExtension(preparedFile.name);
  const path = `${userId}/avatar.${extension}`;

  const { error: uploadError } = await supabase.storage
    .from("profile-pictures")
    .upload(path, preparedFile, { upsert: true });

  if (uploadError) {
    return { data: null, error: uploadError };
  }

  const { data } = supabase.storage.from("profile-pictures").getPublicUrl(path);
  return { data, error: null };
}
