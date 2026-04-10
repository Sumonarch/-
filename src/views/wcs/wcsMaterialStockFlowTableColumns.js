/**
 * 物料库存流水表格默认列（物料管理、库存、独立流水页等共用）
 * 顺序：物料编码 → … → 时间 → 备注；需配合插槽 createdTime、quantity
 */
export const wcsMaterialStockFlowTableColumns = [
  { title: '物料编码', dataIndex: 'materialCode', width: 120, ellipsis: true },
  { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
  { title: '单号', dataIndex: 'orderNo', width: 180, ellipsis: true },
  { title: '库位编码', dataIndex: 'locationCode', width: 120, ellipsis: true },
  {
    title: '数量',
    dataIndex: 'quantity',
    width: 88,
    align: 'right',
    scopedSlots: { customRender: 'quantity' }
  },
  { title: '单位', dataIndex: 'unit', width: 64 },
  { title: '批次', dataIndex: 'batchNo', width: 120, ellipsis: true },
  { title: '操作人', dataIndex: 'operatorName', width: 100, ellipsis: true },
  {
    title: '时间',
    dataIndex: 'createdTime',
    width: 170,
    scopedSlots: { customRender: 'createdTime' }
  },
  { title: '备注', dataIndex: 'remark', ellipsis: true }
]

/** 浅拷贝一份，避免表格「列设置」改动污染其它页面 */
export function getWcsMaterialStockFlowTableColumns () {
  return wcsMaterialStockFlowTableColumns.map((c) => ({ ...c }))
}
