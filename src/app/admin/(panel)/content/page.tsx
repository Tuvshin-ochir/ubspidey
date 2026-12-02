import ContentForm from '@/components/admin/ContentForm';
import { getContent } from '@/lib/content';

export default async function ContentPage() {
  return <ContentForm initial={await getContent()} />;
}
