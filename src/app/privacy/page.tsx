export const metadata = {
  title: 'Privacy Policy | Half-Life',
  description:
    'Privacy policy for Half-Life, a read only survival analytics tool for Solana launchpad tokens.',
};

export default function PrivacyPage() {
  return (
    <main>
      <h1>Privacy Policy</h1>
      <p>
        Half-Life is a read only analytics tool. It queries public Solana
        RPC data and never signs transactions.
      </p>
      <p>
        We do not collect personal data, accounts, or signatures.
      </p>
    </main>
  );
}
