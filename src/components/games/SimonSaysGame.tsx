import SimonSays from '../../experiments/SimonSays';

export default function SimonSaysGame() {
  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full" style={{ maxWidth: 1200 }}>
          <SimonSays onCancel={() => { window.location.href = '/explorations'; }} />
        </div>
      </div>
    </div>
  );
}
