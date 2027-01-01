import { docNgay } from './dinh-dang.ts'
import type { BoLoc } from './dung-bo-loc.ts'
import { ONgay } from './o-ngay.tsx'

/** Thanh tìm dùng chung: từ khóa, khoảng ngày nhận (màn Phiếu lọc ngày ở tiêu đề cột), xóa lọc. */
export function ThanhTim({ boLoc, anNgay }: { boLoc: BoLoc; anNgay?: boolean }) {
  const { tuNgay, denNgay } = boLoc
  const coLoc = [boLoc.tuKhoa, tuNgay, denNgay, boLoc.traTu, boLoc.traDen].some((v) => v !== '')
  const ngaySai = (chu: string) => chu.trim() !== '' && !docNgay(chu)
  return (
    <>
      <div className={anNgay ? 'mds-tim mot-o' : 'mds-tim'}>
        <label>
          Tìm tên, số điện thoại, vị trí, dịch vụ
          <input type="search" value={boLoc.tuKhoa} autoComplete="off" onChange={(e) => boLoc.dat('tuKhoa', e.target.value)} />
        </label>
        {!anNgay && (
          <>
        <label>
          Nhận từ ngày (dd/mm/yyyy)
          <ONgay value={tuNgay} onDoi={(v) => boLoc.dat('tuNgay', v)} />
        </label>
        <label>
          Đến ngày (dd/mm/yyyy)
          <ONgay value={denNgay} onDoi={(v) => boLoc.dat('denNgay', v)} />
        </label>
          </>
        )}
      </div>
      {coLoc && (
        <button type="button" className="phu-nut xoa-loc" onClick={boLoc.xoa}>
          ✕ Xóa lọc
        </button>
      )}
      {!anNgay && (ngaySai(tuNgay) || ngaySai(denNgay)) && (
        <p role="alert" className="loi">
          Ngày cần theo dạng dd/mm/yyyy; ô sai bị bỏ qua.
        </p>
      )}
    </>
  )
}
