import { Inter, Roboto } from 'next/font/google';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const roboto = Roboto({ subsets: ['latin'], variable: '--font-roboto' });

export const metadata = {
  title: 'Seed Test Details',
  description: 'Seed Test Details',
};

export default function SeedTestDetails({ children }) {
  return (
    <div className="dashboard-wrapper">
      {children}
    </div>
  );
}

