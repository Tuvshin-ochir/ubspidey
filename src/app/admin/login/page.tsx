import LoginForm from '@/components/admin/LoginForm';
import DevCredit from '@/components/DevCredit';
import { WebMark } from '@/components/site/glyphs';
import '../admin.css';

export const metadata = { title: 'Нэвтрэх — UB Spidey админ', robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="adm">
      <div className="login">
        <div className="art">
          <WebMark className="webbg" />
          <div className="brand" style={{ border: 0, padding: 0, position: 'relative' }}><span className="mk"><WebMark /></span><div><b>UB SPIDEY</b><small>АДМИН</small></div></div>
          <h2>Сайтаа <em>өөрөө</em> удирд.</h2>
          <p style={{ position: 'relative', color: '#bdb8cc', maxWidth: 420 }}>Захиалга, зураг, текст — бүгдийг эндээс, код бичихгүйгээр.</p>
        </div>
        <LoginForm />
        <footer className="credit"><span>UB Spidey · Админ</span><DevCredit /></footer>
      </div>
    </div>
  );
}
