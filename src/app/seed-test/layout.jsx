import { Inter, Roboto } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const roboto = Roboto({ subsets: ['latin'], variable: '--font-roboto' });

export const metadata = {
  title: 'Seed Test',
  description: 'Seed Test',
};

export default function SeedTestLayput({ children }) {
  return (
    <div className="dashboard-wrapper">
      {children}
    </div>
  );
}

