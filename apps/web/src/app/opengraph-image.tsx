import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Lumen: Os relatórios certos para as pessoas certas';

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 80, background: '#f4f5f6', color: '#1b272c' }}>
        <div style={{ display: 'flex', fontSize: 40, color: '#1f5768' }}>Lumen</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <div style={{ display: 'flex', fontSize: 68, lineHeight: 1.15 }}>Os relatórios certos para as pessoas certas</div>
          <div style={{ display: 'flex', fontSize: 32, lineHeight: 1.4 }}>Portal de relatórios com permissões por grupo e por usuário.</div>
        </div>
        <div style={{ display: 'flex', fontSize: 30 }}>Projeto de Vinicius Virtuoso · viniciusvirtuoso.com</div>
      </div>
    ),
    size,
  );
}
