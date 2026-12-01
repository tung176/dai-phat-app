import { docNgay } from './dinh-dang.ts'
import type { BoLoc } from './dung-bo-loc.ts'

/** Thanh tìm dùng chung cho màn Phiếu và Đồ chưa lấy: từ khóa, khoảng ngày nhận, xóa lọc. */
export function ThanhTim({ boLoc }: { boLoc: BoLoc }) {
  const { tuNgay, denNgay } = boLoc
  const ngaySai = (chu: string) => chu.trim() !== '' && !docNgay(chu)
  return (
    <>
      <div className="mds-tim">
        <label>
          Tìm tên, số điện thoại, vị trí, dịch vụ
          <input type="search" value={boLoc.tuKhoa} autoComplete="off" onChange={(e) => boLoc.dat('tuKhoa', e.target.value)} />
        </label>
        <label>
          Nhận từ ngày (dd/mm/yyyy)
          <input value={tuNgay} onChange={(e) => boLoc.dat('tuNgay', e.target.value)} inputMode="numeric" />
        </label>
        <label>
          Đến ngày (dd/mm/yyyy)
          <input value={denNgay} onChange={(e) => boLoc.dat('denNgay', e.target.value)} inputMode="numeric" />
        </label>
      </div>
      {(boLoc.tuKhoa !== '' || tuNgay !== '' || denNgay !== '') && (
        <button type="button" className="phu-nut xoa-loc" onClick={boLoc.xoa}>
          ✕ Xóa lọc
        </button>
      )}
      {(ngaySai(tuNgay) || ngaySai(denNgay)) && (
        <p role="alert" className="loi">
          Ngày cần theo dạng dd/mm/yyyy; ô sai bị bỏ qua.
        </p>
      )}
    </>
  )
}
