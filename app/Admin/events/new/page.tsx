import AdminEventForm from '@/components/AdminEventForm';
import AdminLayout from '@/components/AdminLayout';

export default function NewAdminEventPage() {
  return (
    <AdminLayout title="Add event">
      <AdminEventForm />
    </AdminLayout>
  );
}
