import { useRef, useState, type InputHTMLAttributes } from 'react'
import { hienTien } from './dinh-dang.ts'
import { themNghin } from './o-tien-so.ts'
import './o-tien.css'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string
  onDoi: (v: string) => void
}

/** Ô tiền: gõ "50" thì gợi ý 50.000; bấm gợi ý, Enter hoặc rời ô đều điền. */
export function OTien({ value, onDoi, onBlur, onKeyDown, ...con }: Props) {
  const [dangO, setDangO] = useState(false)
  /** Chỉ đổi số người dùng vừa gõ, không đụng số có sẵn khi chỉ đi qua ô. */
  const vuaGo = useRef(false)
  const du = themNghin(value)

  function dien() {
    if (vuaGo.current && du !== undefined) onDoi(du)
    vuaGo.current = false
  }

  return (
    <span className="otn">
      <input
        {...con}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(e) => {
          vuaGo.current = true
          onDoi(e.target.value)
        }}
        onFocus={(e) => {
          setDangO(true)
          con.onFocus?.(e)
        }}
        onBlur={(e) => {
          dien()
          setDangO(false)
          onBlur?.(e)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') dien()
          onKeyDown?.(e)
        }}
      />
      {dangO && du !== undefined && (
        <button
          type="button"
          className="otn-goi-y"
          tabIndex={-1}
          // Giữ con trỏ ở ô để nút không biến mất trước khi nhận lần bấm.
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            vuaGo.current = false
            onDoi(du)
          }}
        >
          {hienTien(Number(du))}
        </button>
      )}
    </span>
  )
}
