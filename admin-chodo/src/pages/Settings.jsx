import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Settings({ onError, onFlash }) {
  const [cycleLength, setCycleLength] = useState(10);

  useEffect(() => {
    api('/admin/settings')
      .then((data) => setCycleLength(data.settings.cycle_length))
      .catch((err) => onError?.(err));
  }, [onError]);

  return (
    <section>
      <div className="panel-head">
        <div>
          <h2>Chu kỳ stamp</h2>
          <p>Đạt mốc này thì reset về 0.</p>
        </div>
      </div>
      <div className="card settings-card" style={{ maxWidth: 420 }}>
        <div className="field">
          <label htmlFor="cycleLength">Cycle length</label>
          <input
            id="cycleLength"
            type="number"
            min={1}
            max={255}
            value={cycleLength}
            onChange={(e) => setCycleLength(Number(e.target.value))}
          />
        </div>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              await api('/admin/settings', {
                method: 'PATCH',
                body: JSON.stringify({ cycle_length: Number(cycleLength) }),
              });
              onFlash?.('Đã lưu chu kỳ stamp');
            } catch (err) {
              onError?.(err);
            }
          }}
        >
          Lưu
        </button>
      </div>
    </section>
  );
}
