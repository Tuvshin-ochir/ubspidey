import PasswordForm from '@/components/admin/PasswordForm';
import ResetContent from '@/components/admin/ResetContent';
import { passwordInfo } from '@/lib/password';

export default async function SettingsPage() {
  const info = await passwordInfo();
  return (
    <div className="g2" style={{ alignItems: 'start' }}>
      <PasswordForm custom={info.custom} changedAt={info.changedAt} />
      <div className="panel pad grid" style={{ gap: 10 }}>
        <div className="ph" style={{ marginBottom: 2 }}><h3>Анхны текст рүү буцаах</h3></div>
        <p className="muted">Агуулга хэсгийн бүх текстийг анхны хувилбар руу нь буцаана. Зураг, захиалгад хамаарахгүй.</p>
        <ResetContent />
      </div>
    </div>
  );
}
