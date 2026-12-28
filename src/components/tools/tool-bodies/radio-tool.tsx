import { useEffect, useMemo, useRef, useState } from 'react';
import { Select } from 'radix-ui';
import {
  LuChevronDown,
  LuExternalLink,
  LuPause,
  LuPlay,
  LuRadio,
} from 'react-icons/lu';

import { Slider } from '@/components/slider';
import { useT } from '@/contexts/locale';
import { cn } from '@/helpers/styles';

import styles from '../tools.module.css';

interface Station {
  id: string;
  image: string;
  name: string;
  stream: string;
  website: string;
}

interface StationRecord {
  codec?: unknown;
  favicon?: unknown;
  homepage?: unknown;
  lastcheckok?: unknown;
  name?: unknown;
  stationuuid?: unknown;
  tags?: unknown;
  url_resolved?: unknown;
}

const genres = ['ambient', 'chillout', 'lofi', 'jazz', 'classical'];
const endpoint = 'https://all.api.radio-browser.info/json/stations/search';
const excludedTags = /\b(news|talk|podcast|sports|religion)\b/i;
const RADIO_CACHE_KEY = 'sott-radio-stations-v1';
const RADIO_CACHE_TTL_MS = 15 * 60 * 1000;

let cachedStations: { at: number; stations: Array<Station> } | null = null;

function readCachedStations(): Array<Station> | null {
  const now = Date.now();
  if (cachedStations && now - cachedStations.at < RADIO_CACHE_TTL_MS) {
    return cachedStations.stations;
  }
  try {
    const raw = sessionStorage.getItem(RADIO_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { at?: unknown; stations?: unknown };
    if (
      typeof parsed.at !== 'number' ||
      now - parsed.at >= RADIO_CACHE_TTL_MS ||
      !Array.isArray(parsed.stations) ||
      parsed.stations.length === 0
    ) {
      return null;
    }
    cachedStations = {
      at: parsed.at,
      stations: parsed.stations as Array<Station>,
    };
    return cachedStations.stations;
  } catch {
    return null;
  }
}

function writeCachedStations(stations: Array<Station>): void {
  if (stations.length === 0) return;
  const entry = { at: Date.now(), stations };
  cachedStations = entry;
  try {
    sessionStorage.setItem(RADIO_CACHE_KEY, JSON.stringify(entry));
  } catch {
    // 忽略存储限制或隐私模式异常。
  }
}

function isHttpsUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;

  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function isSomaFm(value: string) {
  return /(^|[/.])somafm\.com\b|\bsomafm\b/i.test(value);
}

function toStation(record: StationRecord): Station | null {
  if (
    typeof record.stationuuid !== 'string' ||
    typeof record.name !== 'string' ||
    !record.name.trim() ||
    record.lastcheckok !== 1 ||
    String(record.codec).toLowerCase() !== 'mp3' ||
    !isHttpsUrl(record.url_resolved) ||
    (typeof record.tags === 'string' && excludedTags.test(record.tags)) ||
    excludedTags.test(record.name) ||
    isSomaFm(record.name) ||
    isSomaFm(record.url_resolved) ||
    (typeof record.homepage === 'string' && isSomaFm(record.homepage))
  ) {
    return null;
  }

  return {
    id: record.stationuuid,
    image:
      isHttpsUrl(record.favicon) && !isSomaFm(record.favicon)
        ? record.favicon
        : '',
    name: record.name.trim(),
    stream: record.url_resolved,
    website: isHttpsUrl(record.homepage) ? record.homepage : '',
  };
}

async function loadStations(signal: AbortSignal): Promise<Array<Station>> {
  const results = await Promise.allSettled(
    genres.map(async genre => {
      const params = new URLSearchParams({
        tag: genre,
        hidebroken: 'true',
        order: 'clickcount',
        reverse: 'true',
        limit: '40',
      });
      const response = await fetch(`${endpoint}?${params}`, { signal });
      if (!response.ok) throw new Error('Could not load stations');
      const data: unknown = await response.json();
      return Array.isArray(data) ? (data as Array<StationRecord>) : [];
    }),
  );

  const stations = new Map<string, Station>();
  for (const result of results) {
    if (result.status !== 'fulfilled') continue;
    for (const record of result.value) {
      const station = toStation(record);
      if (station && !stations.has(station.id))
        stations.set(station.id, station);
    }
  }

  return [...stations.values()].slice(0, 60);
}

export function RadioTool() {
  const { t } = useT();
  const [stations, setStations] = useState<Array<Station>>([]);
  const [selectedId, setSelectedId] = useState('');
  const [volume, setVolume] = useState(60);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [playbackError, setPlaybackError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [selectOpen, setSelectOpen] = useState(false);
  const [visible, setVisible] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const selectedStation = useMemo(
    () => stations.find(station => station.id === selectedId) ?? stations[0],
    [stations, selectedId],
  );

  // Only hit the radio directory once the tools tab is actually on screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setVisible(true);
    });
    observer.observe(root);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible || stations.length > 0) return;

    if (retryKey === 0) {
      const cached = readCachedStations();
      if (cached) {
        setStations(cached);
        setSelectedId(cached[0]?.id ?? '');
        return;
      }
    }

    const controller = new AbortController();
    setLoading(true);
    setLoadError(false);

    loadStations(controller.signal)
      .then(result => {
        if (controller.signal.aborted) return;
        writeCachedStations(result);
        setStations(result);
        setSelectedId(result[0]?.id ?? '');
        setLoadError(result.length === 0);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [visible, stations.length, retryKey]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
  }, [volume, selectedStation]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const changeStation = (id: string) => {
    audioRef.current?.pause();
    setPlaying(false);
    setBuffering(false);
    setPlaybackError(false);
    setImageError(false);
    setSelectedId(id);
  };

  const togglePlayback = async () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      audio.pause();
      return;
    }

    setPlaybackError(false);
    setBuffering(true);
    try {
      await audio.play();
    } catch {
      setBuffering(false);
      setPlaybackError(true);
    }
  };

  return (
    <div className={styles.radioStack} ref={rootRef}>
      {loading ? (
        <div className={styles.radioSkeleton} role="status" aria-live="polite">
          <div className={styles.radioSkeletonArt} />
          <div className={styles.radioSkeletonText}>
            <span />
            <span />
            <p>{t('radio.finding')}</p>
          </div>
        </div>
      ) : loadError ? (
        <div className={styles.radioEmpty} role="alert">
          <LuRadio aria-hidden="true" />
          <p>{t('radio.unavailable')}</p>
          <button
            className={cn(styles.btn, styles.btnPrimary)}
            type="button"
            onClick={() => setRetryKey(key => key + 1)}
          >
            {t('radio.retry')}
          </button>
        </div>
      ) : selectedStation ? (
        <>
          <div className={styles.radioStation}>
            <div className={styles.radioArtwork}>
              {selectedStation.image && !imageError ? (
                <img
                  alt=""
                  src={selectedStation.image}
                  onError={() => setImageError(true)}
                />
              ) : (
                <LuRadio aria-hidden="true" />
              )}
            </div>
            <div className={styles.radioInfo}>
              <span className={styles.radioLive}>
                <span className={styles.radioDot} /> {t('radio.live')}
              </span>
              <h3 title={selectedStation.name}>{selectedStation.name}</h3>
              {selectedStation.website && (
                <a
                  href={selectedStation.website}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  {t('radio.visitStation')}
                  <LuExternalLink aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <div className={styles.field}>
            <span id="radio-station-label">{t('radio.station')}</span>
            <Select.Root
              open={selectOpen}
              value={selectedStation.id}
              onOpenChange={setSelectOpen}
              onValueChange={id => {
                if (id !== selectedStation.id) changeStation(id);
              }}
            >
              <Select.Trigger
                aria-labelledby="radio-station-label"
                className={styles.radioSelectTrigger}
              >
                <Select.Value />
                <Select.Icon className={styles.radioSelectIcon}>
                  <LuChevronDown aria-hidden="true" />
                </Select.Icon>
              </Select.Trigger>
              <Select.Portal>
                <Select.Content
                  className={styles.radioSelectContent}
                  position="popper"
                  side="bottom"
                  align="start"
                  sideOffset={4}
                >
                  <Select.Viewport className={styles.radioSelectViewport}>
                    {stations.map(station => (
                      <Select.Item
                        className={styles.radioSelectOption}
                        key={station.id}
                        value={station.id}
                      >
                        <Select.ItemText>{station.name}</Select.ItemText>
                      </Select.Item>
                    ))}
                  </Select.Viewport>
                </Select.Content>
              </Select.Portal>
            </Select.Root>
          </div>

          <div className={styles.radioControls}>
            <button
              aria-label={playing ? t('radio.pauseAria') : t('radio.playAria')}
              aria-pressed={playing}
              className={cn(styles.radioPlay, playing && styles.radioPlayOn)}
              type="button"
              onClick={togglePlayback}
            >
              {playing ? (
                <LuPause aria-hidden="true" />
              ) : (
                <LuPlay aria-hidden="true" />
              )}
            </button>
            <div className={styles.radioVolume}>
              <div className={styles.radioVolumeLabel}>
                <span>{t('radio.volume')}</span>
                <span className="mono">{volume}%</span>
              </div>
              <Slider
                ariaLabel={t('radio.volumeAria')}
                value={volume}
                onChange={setVolume}
              />
            </div>
          </div>

          <p aria-live="polite" className={styles.radioStatus} role="status">
            {playbackError
              ? t('radio.error')
              : buffering
                ? t('radio.connecting')
                : playing
                  ? t('radio.playing')
                  : t('radio.ready')}
          </p>

          <audio
            ref={audioRef}
            preload="none"
            src={selectedStation.stream}
            onError={() => {
              setPlaying(false);
              setBuffering(false);
              setPlaybackError(true);
            }}
            onPause={() => {
              setPlaying(false);
              setBuffering(false);
            }}
            onPlaying={() => {
              setPlaying(true);
              setBuffering(false);
            }}
            onWaiting={() => setBuffering(true)}
          />
        </>
      ) : null}

      <p className={styles.radioCredit}>
        {t('radio.creditPrefix')}{' '}
        <a
          href="https://www.radio-browser.info/"
          rel="noopener noreferrer"
          target="_blank"
        >
          Radio Browser
        </a>
        {t('radio.creditSuffix')}
      </p>
    </div>
  );
}
