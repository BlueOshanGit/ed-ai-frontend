import { Inter, Roboto } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const roboto = Roboto({ subsets: ['latin'], variable: '--font-roboto' });

export const metadata = {
  title: 'Postmaster',
  description: 'Postmaster',
};

export default function Postmaster({ children }) {
  return (
    <div className="dashboard-wrapper">
      {children}
    </div>
  );
}

