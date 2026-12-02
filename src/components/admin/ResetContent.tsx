'use client';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { resetContentAction } from '@/app/admin/actions';

export default function ResetContent() {
  const [pending, start] = useTransition();
  const router = useRouter();
  return <button className="btn danger sm" style={{ justifySelf: 'start' }} disabled={pending} onClick={() => { if (confirm('Бүх текстийг анхны хувилбар руу буцаах уу?')) start(async () => { await resetContentAction(); router.refresh(); }); }}>{pending ? 'Буцааж байна…' : 'Анхны текст рүү буцаах'}</button>;
}
