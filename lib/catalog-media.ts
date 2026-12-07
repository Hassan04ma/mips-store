const realMedia = {
  beige: ['beige-angle', 'beige-side', 'beige-front'],
  olive: ['olive-angle', 'olive-front', 'olive-footbed'],
  marron: ['marron-front'],
  gris: ['gris-angle', 'gris-front', 'gris-buckle'],
  noir: ['noir-angle'],
}

export const collectionPoster = '/assets/real/studio-olive.webp'
export const collectionVideo = '/assets/real/signature.mp4'

export function catalogMedia(slug: string, recorded?: string[]) {
  if (!Object.hasOwn(realMedia, slug)) return recorded ?? []
  const legacy = [slug === 'beige' ? 'pierre' : 'main', 'cote', 'dessus', 'dessous']
    .map(angle => '/assets/' + slug + '-' + angle + '.jpg')
  if (recorded && (recorded.length !== legacy.length || recorded.some((src, i) => src !== legacy[i]))) return recorded
  return realMedia[slug as keyof typeof realMedia].map(name => '/assets/real/' + name + '.webp')
}
