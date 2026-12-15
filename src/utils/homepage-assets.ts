const assets = import.meta.glob<string>("../assets/homepage/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});

export function homeAsset(file: string): string {
  const asset = assets[`../assets/homepage/${file}`];
  if (!asset) throw new Error(`Missing homepage asset: ${file}`);
  return asset;
}
