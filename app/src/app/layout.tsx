import { ReactNode } from 'react';

import { ChatWidget } from '@repo/ui/chat-widget';

import '@/styles/globals.css';

export const metadata = {
  title: '생산 품질 대시보드',
};

const RootLayout = ({ children }: { children: ReactNode }) => {
  return (
    <html lang="ko">
      <body>
        {children}
        <ChatWidget />
      </body>
    </html>
  );
};

export default RootLayout;
