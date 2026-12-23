import { useRef } from 'react'
import { asset, type Animal } from '../data/menu'

/** The name under an animal. If it talks, a small button opens everything it says in one big bubble. */
export function Nameplate({ animal }: { animal: Animal }) {
  const sheet = useRef<HTMLDialogElement>(null)
  const close = () => sheet.current?.close()

  return (
    <>
      <div className="floater__name" style={{ color: animal.tint }}>
        <p>
          {animal.name}
          {animal.says && (
            <button type="button" className="round" aria-label={`${animal.name} 말풍선 모두 보기`} onClick={() => sheet.current?.showModal()}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M4 3.5h12a1.5 1.5 0 0 1 1.5 1.5v7.5A1.5 1.5 0 0 1 16 14H8.2L4.5 17v-3H4a1.5 1.5 0 0 1-1.5-1.5V5A1.5 1.5 0 0 1 4 3.5ZM6 7.2h8M6 10.3h5" />
              </svg>
            </button>
          )}
        </p>
      </div>
      {animal.says && (
        // The dialog itself is only the empty space around the bubble, so a click on it means "outside".
        <dialog ref={sheet} className="speech" aria-label={`${animal.name} 말풍선`} onClick={(e) => e.target === e.currentTarget && close()}>
          <div className="speech__bubble">
            <button type="button" className="round" aria-label="닫기" onClick={close}>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="m5 5 10 10M15 5 5 15" />
              </svg>
            </button>
            <ul>
              {animal.says.map((line) => (
                <li key={line}>{line.replaceAll(' / ', ' ')}</li>
              ))}
            </ul>
          </div>
          <img src={asset(animal.still)} alt="" />
        </dialog>
      )}
    </>
  )
}
