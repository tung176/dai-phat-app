import { useState } from 'react'
import type { DichVu } from '../core/bang-gia.ts'
import type { CongTacChucNang } from '../core/nhat-ky-phieu.ts'
import type { DichVuSuaSai } from '../core/sua-sai-service.ts'
import type { ChiTietTien } from '../core/tinh-tien.ts'
import type { Phieu, PhuongThuc } from '../core/types.ts'
import { hienNgay, hienTien, nhanNguonPhieu } from './dinh-dang.ts'
import { KhungNoi } from './khung-noi.tsx'
import { KhungTraKhach } from './khung-tra-khach.tsx'
import FormChotTien from './FormChotTien.tsx'
import { BangSuaSai, FormLyDo } from './sua-sai-ui.tsx'

const TEN_PHUONG_THUC: Record<PhuongThuc, string> = {
  'tien-mat': 'Tiền mặt',
  'chuyen-khoan': 'Chuyển khoản',
}

/** Mọi thứ một dòng phiếu cần để vừa xem vừa thao tác. Dùng chung cho màn Phiếu và màn Đồ chưa lấy. */
export interface HanhDongPhieu {
  suaSai: DichVuSuaSai
  congTac: CongTacChucNang
  bangGia: DichVu[]
  chay: (viec: () => Promise<unknown>) => Promise<boolean>
  onChot: (id: string, tien: number, chiTiet: ChiTietTien, moTa?: string) => Promise<boolean>
  onTra: (id: string, tien: number, ngay: string, pt: PhuongThuc) => Promise<boolean>
  /** Từ khung chốt tiền: chốt rồi trả luôn. */
  onChotVaTra: (id: string, tien: number, chiTiet: ChiTietTien, moTa: string | undefined, ngay: string, pt: PhuongThuc) => Promise<boolean>
  onDong: (id: string, lyDo: string) => Promise<boolean>
}

export function DongPhieu(props: {
  phieu: Phieu
  hanhDong: HanhDongPhieu
  /** Chỉ màn Đồ chưa lấy truyền: số ngày tồn và đã quá ngưỡng cảnh báo hay chưa. */
  ton?: { soNgay: number; quaNguong: boolean }
  /** Màn Phiếu: ngày nhận, ngày trả, số tiền nằm ở cột riêng cho thẳng với tiêu đề. */
  theoCot?: boolean
}) {
  const { phieu: p, hanhDong: h } = props
  const [dangTra, setDangTra] = useState(false)
  const [dangDong, setDangDong] = useState(false)
  const [xemHet, setXemHet] = useState(false)
  const nguon = nhanNguonPhieu(p.nguon)
  const conODoTiem = p.nhan === 'Chưa tính tiền' || p.nhan === 'Chờ trả khách'

  const thayThe = (p.thayTheCho || p.thayTheBoi) && (
    <div className="phu">
      {p.thayTheCho && `Thay thế phiếu ${p.thayTheCho}. `}
      {p.thayTheBoi && `Đã được thay bằng phiếu ${p.thayTheBoi}.`}
    </div>
  )

  return (
    <li className={`phieu nhan-${p.trangThai}${props.ton?.quaNguong ? ' qua-nguong' : ''}`}>
      <div className="dau">
        <strong>{p.khach.tenHienThi}</strong>
        <span className="nhom-nhan">
          {nguon && <span className={nguon.canhBao ? 'nhan nhan-canh-bao' : 'nhan nhan-nguon'}>{nguon.chu}</span>}
          <span className="nhan">{p.nhan}</span>
        </span>
      </div>
      {/* Mô tả dài bị cắt bằng dấu "…"; bấm vào để xem đủ. */}
      <button
        type="button"
        className="mo-ta"
        aria-expanded={xemHet}
        title={`${p.moTa}${p.ghiChu ? ` (${p.ghiChu})` : ''}`}
        onClick={() => setXemHet(!xemHet)}
      >
        <span>
          {p.moTa}
          {p.ghiChu ? ` (${p.ghiChu})` : ''}
        </span>
      </button>
      {props.theoCot ? (
        <>
          <div className="o-ngay-nhan">
            <span className="o-nhan">Nhận </span>
            {hienNgay(p.ngayNhan) || 'chưa rõ ngày'}
          </div>
          <div className="o-ngay-tra">
            <span className="o-nhan">Trả </span>
            {p.ngayTra ? hienNgay(p.ngayTra) : '—'}
            {p.ngayTra && p.phuongThuc && <div className="phu">{TEN_PHUONG_THUC[p.phuongThuc]}</div>}
          </div>
          <div className="o-tien">{p.tongTien !== undefined ? hienTien(p.tongTien) : '—'}</div>
          {thayThe && <div className="o-thay-the">{thayThe}</div>}
        </>
      ) : (
        <div className="thong-tin">
          <div className="phu">
            Nhận {hienNgay(p.ngayNhan) || 'chưa rõ ngày'}
            {p.tongTien !== undefined && ` · ${hienTien(p.tongTien)}`}
            {p.ngayTra && p.phuongThuc && ` · Trả ${hienNgay(p.ngayTra)} (${TEN_PHUONG_THUC[p.phuongThuc]})`}
          </div>
          {props.ton && (
            <div className="ton">
              {props.ton.soNgay} ngày ở tiệm{props.ton.quaNguong ? ' - quá hạn' : ''}
            </div>
          )}
          {thayThe}
        </div>
      )}
      <div className="thao-tac">
        <BangSuaSai phieu={p} bangGia={h.bangGia} suaSai={h.suaSai} congTac={h.congTac} chay={h.chay} />
        {p.nhan === 'Chưa tính tiền' && (
          <FormChotTien
            phieu={p}
            bangGia={h.bangGia}
            onChot={(tien, chiTiet, moTa) => h.onChot(p.id, tien, chiTiet, moTa)}
            onChotVaTra={(tien, chiTiet, moTa, ngay, pt) => h.onChotVaTra(p.id, tien, chiTiet, moTa, ngay, pt)}
          />
        )}
        {p.nhan === 'Chờ trả khách' && p.tongTien !== undefined && (
          <div className="tra-khach">
            <button type="button" className="nut-tra" aria-expanded={dangTra} onClick={() => setDangTra(!dangTra)}>
              Trả khách
            </button>
            {dangTra && (
              <KhungNoi
                nhan={`Trả khách ${p.khach.ten}`}
                tieuDe={p.khach.tenHienThi}
                phu={`Nhận ${hienNgay(p.ngayNhan)}`}
                nhanDong="Đóng khung trả khách"
                onDong={() => setDangTra(false)}
              >
                <div className="khung-noi-than">
                  <p>
                    {p.moTa}
                    {p.ghiChu ? ` (${p.ghiChu})` : ''}
                  </p>
                  <p>
                    <strong>Số tiền: {hienTien(p.tongTien)}</strong>
                  </p>
                </div>
                <div className="khung-noi-chan">
                  <KhungTraKhach
                    tien={p.tongTien}
                    ngayNhan={p.ngayNhan}
                    onTra={(ngay, pt) => h.onTra(p.id, p.tongTien!, ngay, pt)}
                    onQuayLai={() => setDangTra(false)}
                  />
                </div>
              </KhungNoi>
            )}
          </div>
        )}
        {conODoTiem && !dangDong && (
          <button
          type="button"
          className="phu-nut dong-phieu-nut"
          aria-label={`Đóng phiếu ${p.khach.ten}`}
          title={`Đóng phiếu ${p.khach.ten}`}
          onClick={() => setDangDong(true)}
        >
          Đóng phiếu
        </button>
        )}
        {conODoTiem && dangDong && (
          <FormLyDo
            nhan="Lý do đóng phiếu (ví dụ: khách đã lấy đồ từ lâu, không còn đồ ở tiệm)"
            goi="Đóng phiếu"
            coNutDong
            onXacNhan={(lyDo) => h.onDong(p.id, `Đóng phiếu: ${lyDo.trim()}`)}
            onDong={() => setDangDong(false)}
          />
        )}
      </div>
    </li>
  )
}
