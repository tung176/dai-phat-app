/** Số phiếu đã dùng từng dịch vụ, để mọi ô tìm dịch vụ xếp dịch vụ dùng nhiều lên trên. */
import { createContext } from 'react'

export const MucDungDichVu = createContext<Map<string, number>>(new Map())
