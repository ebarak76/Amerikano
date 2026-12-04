import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import type { Season, Match } from '../types'
import { generateId } from '../store'
import { calculateRotation } from '../utils'
import Header from '../components/Header'
import NotFound from '../components/NotFound'
import Avatar from '../components/Avatar'

interface Props {
  getSeason: (id: string) => Season | undefined
  updateSeason: (season: Season) => void
}

export default function NewMatchPage({ getSeason, updateSeason }: Props) {
  const { seasonId } = useParams<{ seasonId: string }>()
  const navigate = useNavigate()
  const season = getSeason(seasonId!)
  const [selected, setSelected] = useState<Set<string>>(new Set())

  if (!season) return <NotFound message="Sezon bulunamadı." />

  // 4 oyuncudan fazlası varsa her maçta biri (veya birkaçı) dışarıda kalır;
  // sırayı kaybetmemek için öneriyi ve maç sayılarını göster.
  const rotation = calculateRotation(season)
  const hasRotation = rotation.restCount > 0
  const restingIds = new Set(rotation.suggestedRestIds)
  const suggestedPlayers = season.players.filter(p => !restingIds.has(p.id))
  const restingPlayers = season.players.filter(p => restingIds.has(p.id))

  function applySuggestion() {
    setSelected(new Set(suggestedPlayers.map(p => p.id)))
  }

  function toggle(id: string) {
    const next = new Set(selected)
    if (next.has(id)) {
      next.delete(id)
    } else {
      if (next.size >= 4) return
      next.add(id)
    }
    setSelected(next)
  }

  function startMatch() {
    if (selected.size !== 4) return alert('Tam olarak 4 oyuncu seçin.')

    const match: Match = {
      id: generateId(),
      playerIds: [...selected],
      games: [],
      completed: false,
      createdAt: new Date().toISOString(),
    }

    const updated = { ...season!, matches: [...season!.matches, match] }
    updateSeason(updated)
    navigate(`/season/${season!.id}/match/${match.id}`, { replace: true })
  }

  return (
    <div className="flex flex-col min-h-svh bg-navy-50">
      <Header title="Yeni Maç" back={`/season/${seasonId}`} />
      <div className="flex-1 p-4 space-y-4 page-enter">
        <div className="flex items-center justify-between">
          <p className="text-sm text-navy-500 font-medium flex items-center gap-2">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
            </svg>
            4 oyuncu seçin
          </p>
          <span className={`text-sm font-bold px-3.5 py-1.5 rounded-full ${
            selected.size === 4 ? 'bg-green-100 text-green-700' : 'bg-navy-100 text-navy-400'
          }`}>
            {selected.size}/4
          </span>
        </div>

        {hasRotation && (
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-navy-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-bold text-navy-400 uppercase tracking-wider flex items-center gap-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                  <path d="M21 3v5h-5" />
                  <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
                  <path d="M3 21v-5h5" />
                </svg>
                Rotasyon
              </h2>
              <span className={`text-[10px] px-2.5 py-1 rounded-full font-bold shrink-0 ${
                rotation.spread === 0
                  ? 'bg-green-100 text-green-700'
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {rotation.spread === 0 ? 'Dengeli' : `${rotation.spread} maç fark`}
              </span>
            </div>

            <div>
              <p className="text-[11px] text-navy-400 font-semibold mb-1.5">Dinlenme sırası</p>
              <div className="flex flex-wrap gap-2">
                {restingPlayers.map(p => {
                  const row = rotation.rows.find(r => r.player.id === p.id)
                  return (
                    <span key={p.id} className="bg-amber-50 border border-amber-200 text-amber-800 pl-1.5 pr-3 py-1.5 rounded-full text-sm font-bold flex items-center gap-2">
                      <Avatar name={p.name} size="sm" />
                      {p.name}
                      <span className="text-[10px] font-semibold text-amber-600">
                        {row?.byes ?? 0} dinlenme
                      </span>
                    </span>
                  )
                })}
              </div>
            </div>

            <div>
              <p className="text-[11px] text-navy-400 font-semibold mb-1.5">Oynanan maçlar</p>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {rotation.rows.map(r => (
                  <span key={r.player.id} className="text-xs text-navy-600 font-semibold tabular-nums">
                    {r.player.name.split(' ')[0]}
                    <span className="text-navy-400 font-bold ml-1">{r.played}</span>
                  </span>
                ))}
              </div>
            </div>

            <button
              onClick={applySuggestion}
              className="w-full bg-navy-100 text-navy-700 py-3 rounded-xl font-bold text-sm active:bg-navy-200 transition-colors flex items-center justify-center gap-2"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Önerilen {suggestedPlayers.length}'lüyü seç
            </button>
          </div>
        )}

        <div className="space-y-2">
          {season.players.map(p => (
            <button
              key={p.id}
              onClick={() => toggle(p.id)}
              className={`w-full flex items-center gap-3 px-4 py-4 rounded-2xl border-2 font-semibold transition-all text-base ${
                selected.has(p.id)
                  ? 'border-navy-600 bg-navy-700 text-white shadow-lg shadow-navy-700/20'
                  : 'border-navy-100 bg-white text-navy-600'
              } active:scale-[0.98]`}
            >
              <Avatar name={p.name} size="md" />
              <span className="flex-1 text-left">{p.name}</span>
              {hasRotation && restingIds.has(p.id) && !selected.has(p.id) && (
                <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-amber-100 text-amber-700 shrink-0">
                  sıra onda
                </span>
              )}
              {selected.has(p.id) && (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={selected.has(p.id) ? 'white' : '#1e3157'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </button>
          ))}
        </div>

        <button
          onClick={startMatch}
          disabled={selected.size !== 4}
          className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white py-4 rounded-2xl text-lg font-bold active:scale-[0.97] transition-transform shadow-lg shadow-red-600/30 disabled:opacity-40 disabled:shadow-none disabled:active:scale-100"
        >
          Maçı Başlat
        </button>
      </div>
    </div>
  )
}
