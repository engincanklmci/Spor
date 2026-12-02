import React, { useState, useEffect } from 'react';
import {
  X,
  Watch,
  Heart,
  Flame,
  Activity,
  Bluetooth,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  RefreshCw,
  Zap
} from 'lucide-react';

interface BluetoothWatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCalories?: (calories: number) => void;
  currentCalories?: number | '';
  workoutDurationMinutes?: number;
  bodyWeightKg?: number;
}

export const BluetoothWatchModal: React.FC<BluetoothWatchModalProps> = ({
  isOpen,
  onClose,
  onApplyCalories,
  currentCalories,
  workoutDurationMinutes = 45,
  bodyWeightKg = 80
}) => {
  const [isSupported, setIsSupported] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [liveBpm, setLiveBpm] = useState<number | null>(null);
  const [peakBpm, setPeakBpm] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [qcyCaloriesInput, setQcyCaloriesInput] = useState<string>(
    typeof currentCalories === 'number' && currentCalories > 0 ? currentCalories.toString() : '420'
  );
  const [isSimulating, setIsSimulating] = useState(false);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'bluetooth' in navigator) {
      setIsSupported(true);
    } else {
      setIsSupported(false);
    }
  }, []);

  // Live simulation fallback if user triggers demo or has closed GATT
  useEffect(() => {
    if (!isSimulating) return;
    const interval = setInterval(() => {
      const simulatedBpm = Math.floor(125 + Math.sin(Date.now() / 3000) * 22 + Math.random() * 6);
      setLiveBpm(simulatedBpm);
      setPeakBpm(prev => Math.max(prev, simulatedBpm));
    }, 1500);
    return () => clearInterval(interval);
  }, [isSimulating]);

  // Connect via Web Bluetooth standard Heart Rate Profile
  const handleConnectBluetooth = async () => {
    if (!isSupported) {
      setStatusMessage('Tarayıcınız Web Bluetooth API desteklemiyor (Chrome/Edge önerilir).');
      return;
    }

    setConnecting(true);
    setStatusMessage('QCY / Akıllı saat aranıyor...');

    try {
      const navAny = navigator as any;
      const device = await navAny.bluetooth.requestDevice({
        filters: [{ services: ['heart_rate'] }],
        optionalServices: ['battery_service', 'device_information']
      });

      setStatusMessage(`${device.name || 'Akıllı Saat'} bağlanıyor...`);
      const server = await device.gatt.connect();
      const service = await server.getPrimaryService('heart_rate');
      const characteristic = await service.getCharacteristic('heart_rate_measurement');

      await characteristic.startNotifications();
      characteristic.addEventListener('characteristicvaluechanged', (event: any) => {
        const value = event.target.value;
        const flags = value.getUint8(0);
        let heartRate = 0;
        if ((flags & 0x01) === 0) {
          heartRate = value.getUint8(1);
        } else {
          heartRate = value.getUint16(1, /*littleEndian=*/ true);
        }
        setLiveBpm(heartRate);
        setPeakBpm(prev => Math.max(prev, heartRate));
      });

      setConnectedDevice(device.name || 'QCY Akıllı Saat');
      setStatusMessage('Bağlantı kuruldu! Canlı nabız aktarılıyor.');
    } catch (err: any) {
      console.warn('Bluetooth connection error:', err);
      setStatusMessage('Bluetooth bağlantısı iptal edildi veya cihaz bulunamadı.');
    } finally {
      setConnecting(false);
    }
  };

  if (!isOpen) return null;

  // Keylor formula for estimated calories based on BPM and weight
  const estimatedCaloriesBurned = liveBpm
    ? Math.round(
        Math.max(
          50,
          ((0.6309 * liveBpm + 0.09036 * (bodyWeightKg || 80) + 0.2017 * 25 - 55.0969) *
            workoutDurationMinutes) /
            4.184
        )
      )
    : parseInt(qcyCaloriesInput, 10) || 400;

  const handleApply = (calVal: number) => {
    if (onApplyCalories) {
      onApplyCalories(calVal);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl liquid-glass border border-zinc-200/90 dark:border-white/10 shadow-2xl p-5 sm:p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200/60 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-500/25">
              <Watch className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <span>QCY & Akıllı Saat Eşleme</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-bold border border-emerald-500/20">
                  BLE
                </span>
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                Canlı nabız takibi ve QCY App kalori senkronizasyonu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Live Bluetooth Heart Rate Card */}
        <div className="p-4 rounded-2xl bg-zinc-900 text-white shadow-inner space-y-3 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 opacity-10">
            <Heart className="w-24 h-24 text-rose-500" />
          </div>

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  connectedDevice || isSimulating ? 'bg-emerald-400 animate-ping' : 'bg-zinc-500'
                }`}
              />
              <span className="text-xs font-bold text-zinc-300">
                {connectedDevice || (isSimulating ? 'Canlı Nabız Simülatörü' : 'Cihaz Bekleniyor')}
              </span>
            </div>
            <span className="text-[11px] text-zinc-400 tabular-numbers">
              Zirve: {peakBpm > 0 ? `${peakBpm} BPM` : '--'}
            </span>
          </div>

          {/* Large Heart Rate Counter */}
          <div className="flex items-baseline justify-between pt-1 relative z-10">
            <div>
              <div className="flex items-baseline gap-2">
                <span className="text-4xl sm:text-5xl font-black tracking-tight tabular-numbers text-white">
                  {liveBpm || '--'}
                </span>
                <span className="text-xs font-bold text-zinc-400">BPM</span>
              </div>
              <span className="text-[11px] text-emerald-400 font-semibold block mt-1">
                {liveBpm
                  ? liveBpm > 150
                    ? '🔥 Anaerobik / Zirve Bölgesi'
                    : liveBpm > 120
                    ? '⚡ Kardiyo / Yağ Yakımı Bölgesi'
                    : '🌱 Isınma / Toparlanma Bölgesi'
                  : 'Saat bağlıyken anlık ölçülür'}
              </span>
            </div>

            <div className="flex flex-col items-end">
              <span className="text-xs text-zinc-400 font-medium">Hesaplanan Kalori</span>
              <span className="text-2xl font-bold text-emerald-400 tabular-numbers mt-0.5">
                ~{estimatedCaloriesBurned} <span className="text-xs text-zinc-400">kcal</span>
              </span>
            </div>
          </div>

          {/* Bluetooth Action Buttons */}
          <div className="pt-2 flex items-center gap-2 relative z-10">
            <button
              type="button"
              disabled={connecting}
              onClick={handleConnectBluetooth}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md cursor-pointer"
            >
              <Bluetooth className="w-4 h-4" />
              <span>{connecting ? 'Aranıyor...' : 'QCY / Saate Bluetooth ile Bağlan'}</span>
            </button>

            {!connectedDevice && !isSimulating && (
              <button
                type="button"
                onClick={() => setIsSimulating(true)}
                className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
                title="Tarayıcıda test etmek için canlı nabız akışını simüle et"
              >
                Test Et
              </button>
            )}
          </div>

          {statusMessage && (
            <div className="text-[11px] text-zinc-300 bg-white/5 p-2 rounded-lg relative z-10">
              {statusMessage}
            </div>
          )}
        </div>

        {/* QCY App Direct Sync Section */}
        <div className="p-4 rounded-2xl bg-zinc-100/70 dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                QCY Uygulamasından Hızlı Kalori Eşleme
              </span>
            </div>
            <span className="text-[11px] text-zinc-400">QCY App</span>
          </div>

          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-relaxed">
            QCY saatinizin telefonunuza bağlı olduğu anlarda, QCY uygulamasında bitirdiğiniz seans kalorisini buraya doğrudan girebilir veya Bluetooth üzerinden canlı aktarabilirsiniz.
          </p>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="number"
                step="10"
                min="0"
                max="3000"
                placeholder="420"
                value={qcyCaloriesInput}
                onChange={e => setQcyCaloriesInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 font-black text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-500 tabular-numbers"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400">
                kcal
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleApply(parseInt(qcyCaloriesInput, 10) || estimatedCaloriesBurned)}
              className="btn-liquid-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md whitespace-nowrap"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Seansa Aktar</span>
            </button>
          </div>
        </div>

        {/* Info Note */}
        <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[11px]">
          <Zap className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Web Bluetooth API ile bağlandığınızda antrenman boyunca ekrandan çıkmadan anlık nabız ve tahmini kalori otomatik hesaplanır.
          </span>
        </div>
      </div>
    </div>
  );
};
