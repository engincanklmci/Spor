import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Camera,
  Upload,
  Calendar,
  Scale,
  Trash2,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { TransformationPhoto } from '../types';
import {
  getTransformationPhotos,
  saveTransformationPhoto,
  deleteTransformationPhoto,
  compressImageFile
} from '../lib/storage';

interface TransformationCompareModalProps {
  isOpen: boolean;
  onClose: () => void;
  latestWeight?: number | '';
}

export const TransformationCompareModal: React.FC<TransformationCompareModalProps> = ({
  isOpen,
  onClose,
  latestWeight
}) => {
  const [photos, setPhotos] = useState<TransformationPhoto[]>(() => getTransformationPhotos());
  const [activeTab, setActiveTab] = useState<'compare' | 'gallery' | 'upload'>('compare');

  // Comparison selections (IDs)
  const [beforeId, setBeforeId] = useState<string>('');
  const [afterId, setAfterId] = useState<string>('');
  const [sliderPos, setSliderPos] = useState<number>(50); // 0 to 100 percentage
  const [isDragging, setIsDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Upload Form State
  const [uploadDate, setUploadDate] = useState(new Date().toISOString().split('T')[0]);
  const [uploadPose, setUploadPose] = useState<'front' | 'side' | 'back' | 'other'>('front');
  const [uploadWeight, setUploadWeight] = useState<string>(
    typeof latestWeight === 'number' && latestWeight > 0 ? latestWeight.toString() : ''
  );
  const [uploadNotes, setUploadNotes] = useState('');
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    const list = getTransformationPhotos();
    setPhotos(list);
    if (list.length >= 2) {
      // default: earliest is before, latest is after
      const sorted = [...list].sort((a, b) => (a.date > b.date ? 1 : -1));
      setBeforeId(sorted[0].id);
      setAfterId(sorted[sorted.length - 1].id);
    } else if (list.length === 1) {
      setBeforeId(list[0].id);
      setAfterId(list[0].id);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const beforePhoto = photos.find(p => p.id === beforeId) || photos[0];
  const afterPhoto = photos.find(p => p.id === afterId) || photos[photos.length - 1];

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement> | PointerEvent) => {
    if (!isDragging || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    const pct = Math.round((x / rect.width) * 100);
    setSliderPos(pct);
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedImageFile(file);
    try {
      const compressed = await compressImageFile(file, 900, 0.82);
      setImagePreview(compressed);
      setUploadError(null);
    } catch (err: any) {
      setUploadError('Görsel işlenemedi. Lütfen başka bir fotoğraf seçin.');
    }
  };

  const handleSaveNewPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imagePreview) {
      setUploadError('Lütfen bir fotoğraf seçin.');
      return;
    }

    setIsUploading(true);
    try {
      const newPhoto: TransformationPhoto = {
        id: `photo-${Date.now()}`,
        date: uploadDate,
        pose: uploadPose,
        imageUrl: imagePreview,
        weightKg: uploadWeight ? parseFloat(uploadWeight) : '',
        notes: uploadNotes.trim() || undefined,
        createdAt: new Date().toISOString()
      };

      saveTransformationPhoto(newPhoto);
      const updated = getTransformationPhotos();
      setPhotos(updated);

      if (!beforeId) setBeforeId(newPhoto.id);
      setAfterId(newPhoto.id);

      // Reset form
      setImagePreview(null);
      setSelectedImageFile(null);
      setUploadNotes('');
      setActiveTab('compare');
    } catch (err) {
      setUploadError('Fotoğraf kaydedilirken hata oluştu.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeletePhoto = (id: string) => {
    deleteTransformationPhoto(id);
    const updated = getTransformationPhotos();
    setPhotos(updated);
    if (beforeId === id && updated.length > 0) setBeforeId(updated[0].id);
    if (afterId === id && updated.length > 0) setAfterId(updated[updated.length - 1].id);
  };

  // Weight difference calculation
  const weightDiff =
    beforePhoto &&
    afterPhoto &&
    typeof beforePhoto.weightKg === 'number' &&
    typeof afterPhoto.weightKg === 'number'
      ? (afterPhoto.weightKg - beforePhoto.weightKg).toFixed(1)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-3 sm:p-4">
      <div className="w-full max-w-2xl rounded-3xl titanium-card shadow-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150 font-body">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center border border-orange-500/25">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-display italic uppercase tracking-tight text-[var(--text-main)] flex items-center gap-1.5">
                <span>VÜCUT DÖNÜŞÜMÜ & FORM.</span>
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Önce / Sonra (Before / After) kaydırıcısı ve gelişim albümü
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-zinc-200/50 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-zinc-100/80 dark:bg-black/30 border border-[var(--border-subtle)]">
          <button
            type="button"
            onClick={() => setActiveTab('compare')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'compare'
                ? 'bg-white dark:bg-[#202328] text-[var(--text-main)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
            }`}
          >
            Karşılaştırma (Slider)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('gallery')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'gallery'
                ? 'bg-white dark:bg-[#202328] text-[var(--text-main)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
            }`}
          >
            Galeri ({photos.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-white dark:bg-[#202328] text-[var(--text-main)] shadow-xs border border-[var(--border-subtle)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-main)]'
            }`}
          >
            + Fotoğraf Ekle
          </button>
        </div>

        {/* TAB 1: COMPARE SLIDER */}
        {activeTab === 'compare' && (
          <div className="space-y-4">
            {photos.length < 2 ? (
              <div className="p-8 text-center rounded-3xl bg-zinc-100/60 dark:bg-white/[0.02] border border-dashed border-zinc-300 dark:border-zinc-700 space-y-3">
                <Camera className="w-10 h-10 mx-auto text-zinc-400" />
                <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-200">
                  Karşılaştırma için en az 2 fotoğraf gereklidir
                </h3>
                <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                  Farklı tarihlerde çektiğiniz form fotoğraflarını yükleyerek gelişim kaydırıcısını aktif edin.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('upload')}
                  className="btn-titanium-primary px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  İlk Fotoğrafı Yükle
                </button>
              </div>
            ) : (
              <div className="space-y-3 font-body">
                {/* Selectors for Before / After */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Önceki (Before)
                    </label>
                    <select
                      value={beforeId}
                      onChange={e => setBeforeId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#202328] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] text-xs focus:outline-none"
                    >
                      {photos.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.date} · {p.pose === 'front' ? 'Ön' : p.pose === 'side' ? 'Yan' : 'Sırt'}
                          {p.weightKg ? ` (${p.weightKg} kg)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                      Sonraki (After)
                    </label>
                    <select
                      value={afterId}
                      onChange={e => setAfterId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#202328] border border-[var(--border-subtle)] font-bold text-[var(--text-main)] text-xs focus:outline-none"
                    >
                      {photos.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.date} · {p.pose === 'front' ? 'Ön' : p.pose === 'side' ? 'Yan' : 'Sırt'}
                          {p.weightKg ? ` (${p.weightKg} kg)` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Net Change Metric Banner */}
                {weightDiff !== null && (
                  <div className="p-3 rounded-2xl bg-zinc-100/70 dark:bg-white/[0.03] border border-[var(--border-subtle)] flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-secondary)]">
                      Vücut Ağırlığı Değişimi:
                    </span>
                    <span
                      className={`font-black text-sm tabular-numbers px-2.5 py-0.5 rounded-lg border ${
                        parseFloat(weightDiff) < 0
                          ? 'bg-orange-500/10 text-[var(--accent-primary)] border-orange-500/25'
                          : 'bg-orange-500/10 text-[var(--accent-primary)] border-orange-500/25'
                      }`}
                    >
                      {parseFloat(weightDiff) > 0 ? '+' : ''}
                      {weightDiff} kg
                    </span>
                  </div>
                )}

                {/* Interactive Drag Split Slider Canvas */}
                {beforePhoto && afterPhoto && (
                  <div
                    ref={containerRef}
                    onPointerDown={e => {
                      setIsDragging(true);
                      handlePointerMove(e);
                    }}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    className="relative w-full h-80 sm:h-96 rounded-3xl overflow-hidden shadow-xl select-none cursor-ew-resize bg-zinc-900 border border-zinc-200/80 dark:border-white/10"
                  >
                    {/* After Image (Full background) */}
                    <img
                      src={afterPhoto.imageUrl}
                      alt="Sonraki Form"
                      className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                    />

                    {/* Before Image (Clipped overlay) */}
                    <div
                      style={{ width: `${sliderPos}%` }}
                      className="absolute inset-0 h-full overflow-hidden border-r-2 border-white pointer-events-none"
                    >
                      <img
                        src={beforePhoto.imageUrl}
                        alt="Önceki Form"
                        className="absolute inset-0 w-full h-full object-cover max-w-none"
                        style={{
                          width: containerRef.current ? `${containerRef.current.clientWidth}px` : '100%'
                        }}
                      />
                    </div>

                    {/* Labels */}
                    <div className="absolute top-3 left-3 pointer-events-none z-10 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-white text-[11px] font-bold border border-white/20">
                      Önce ({beforePhoto.date}) {beforePhoto.weightKg ? `· ${beforePhoto.weightKg}kg` : ''}
                    </div>

                    <div className="absolute top-3 right-3 pointer-events-none z-10 px-2.5 py-1 rounded-xl bg-black/60 backdrop-blur-md text-white text-[11px] font-bold border border-white/20">
                      Sonra ({afterPhoto.date}) {afterPhoto.weightKg ? `· ${afterPhoto.weightKg}kg` : ''}
                    </div>

                    {/* Draggable Divider Handle */}
                    <div
                      style={{ left: `${sliderPos}%` }}
                      className="absolute top-0 bottom-0 -ml-4 w-8 flex items-center justify-center pointer-events-none z-20"
                    >
                      <div className="w-8 h-8 rounded-full bg-white text-zinc-900 shadow-xl flex items-center justify-center border-2 border-[#FF650B]">
                        <Sliders className="w-4 h-4 text-[#FF650B]" />
                      </div>
                    </div>
                  </div>
                )}
                <p className="text-[11px] text-center text-[var(--text-muted)] font-body">
                  Görseli sağa / sola kaydırarak form değişimini inceleyin
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: GALLERY */}
        {activeTab === 'gallery' && (
          <div className="space-y-3">
            {photos.length === 0 ? (
              <div className="text-center py-8 text-xs text-zinc-400">
                Henüz albüme fotoğraf eklenmemiş.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map(p => (
                  <div
                    key={p.id}
                    className="group relative rounded-2xl overflow-hidden border border-zinc-200/80 dark:border-white/10 bg-zinc-900 aspect-3/4 shadow-sm"
                  >
                    <img
                      src={p.imageUrl}
                      alt={p.date}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex flex-col justify-end p-2.5 text-white">
                      <span className="text-xs font-bold tabular-numbers">{p.date}</span>
                      <div className="flex items-center justify-between text-[10px] text-zinc-300 mt-0.5">
                        <span>
                          {p.pose === 'front' ? 'Ön' : p.pose === 'side' ? 'Yan' : 'Sırt'}
                          {p.weightKg ? ` · ${p.weightKg}kg` : ''}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeletePhoto(p.id)}
                          className="p-1 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                          title="Sil"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: UPLOAD NEW PHOTO */}
        {activeTab === 'upload' && (
          <form onSubmit={handleSaveNewPhoto} className="space-y-3.5">
            {/* File Upload Box */}
            <div className="relative border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-[var(--accent-primary)] rounded-3xl p-6 text-center cursor-pointer transition-colors overflow-hidden font-body">
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              {imagePreview ? (
                <div className="space-y-2">
                  <img
                    src={imagePreview}
                    alt="Seçilen Form"
                    className="h-44 mx-auto rounded-2xl object-cover shadow-md"
                  />
                  <span className="text-xs font-bold text-[var(--accent-primary)] block">
                    Görsel Seçildi (Değiştirmek için tıklayın)
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-orange-500/15 text-[var(--accent-primary)] flex items-center justify-center mx-auto border border-orange-500/20">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="text-xs font-bold text-[var(--text-main)]">
                    Form Fotoğrafı Çek veya Seç
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    JPG, PNG formatında net ışıklı form fotoğrafı
                  </p>
                </div>
              )}
            </div>

            {uploadError && (
              <div className="text-xs text-rose-500 bg-rose-500/10 p-2.5 rounded-xl font-medium">
                {uploadError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 font-body">
              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">Tarih</label>
                <input
                  type="date"
                  value={uploadDate}
                  onChange={e => setUploadDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#202328] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)]"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                  Vücut Ağırlığı (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="80.5"
                  value={uploadWeight}
                  onChange={e => setUploadWeight(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#202328] border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-main)]"
                />
              </div>
            </div>

            {/* Pose selector */}
            <div className="font-body">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">Poz Türü</label>
              <div className="grid grid-cols-4 gap-2">
                {[
                  { key: 'front', label: 'Ön (Front)' },
                  { key: 'side', label: 'Yan (Side)' },
                  { key: 'back', label: 'Sırt (Back)' },
                  { key: 'other', label: 'Diğer' }
                ].map(p => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setUploadPose(p.key as any)}
                    className={`py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      uploadPose === p.key
                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs'
                        : 'bg-white dark:bg-[#202328] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading || !imagePreview}
              className="w-full py-3 rounded-2xl btn-titanium-primary font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:opacity-50 font-body"
            >
              <span>{isUploading ? 'Kaydediliyor...' : 'Fotoğrafı Albüme Kaydet'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
