const downloadImage = (imageUrl: string, fileName: string) => {
  const link = document.createElement("a");
  link.href = imageUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export default downloadImage;

/** A file name from a map's title; other languages keep their letters. */
export function pngName(title: string): string {
  const english = document.documentElement.lang === "en";
  const separators = english ? /[^\w]+/g : /[^\p{L}\p{M}\p{N}_]+/gu;
  return `${title.replace(separators, "_")}.png`;
}
