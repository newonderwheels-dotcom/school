import { listPhotos } from "@/lib/photos-store";
import { GalleryExperience } from "@/components/GalleryExperience";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const photos = await listPhotos(false);
  return <GalleryExperience initialPhotos={photos} />;
}
