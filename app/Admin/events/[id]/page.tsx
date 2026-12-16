'use client';

import { useParams } from 'next/navigation';
import AdminEventForm from '@/components/AdminEventForm';
import AdminLayout from '@/components/AdminLayout';

export default function EditAdminEventPage() {
  const params = useParams<{ id: string }>();
  return (
    <AdminLayout title="Edit event">
      <AdminEventForm eventId={params.id} />
    </AdminLayout>
  );
}
