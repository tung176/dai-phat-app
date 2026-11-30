/** Đưa nội dung CSV cho trình duyệt tải về máy. */
export function taiCsv(ten: string, noiDung: string) {
  const url = URL.createObjectURL(new Blob([noiDung], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = ten
  a.click()
  URL.revokeObjectURL(url)
}
