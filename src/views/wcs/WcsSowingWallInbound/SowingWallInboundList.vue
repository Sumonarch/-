<template>
  <div>
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="入库单号">
                <a-input v-model="queryParam.orderCode" allow-clear placeholder="请输入入库单号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="物料编码">
                <a-input v-model="queryParam.materialCode" allow-clear placeholder="请输入物料编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="物料名称">
                <a-input v-model="queryParam.materialName" allow-clear placeholder="请输入物料名称" />
              </a-form-item>
            </a-col>
          </a-row>
          <a-row :gutter="48" style="margin-top: 16px;">
            <a-col :md="8" :sm="24">
              <a-form-item label="库位编码">
                <a-input v-model="queryParam.locationCode" allow-clear placeholder="请输入库位编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="() => queryParam = {}">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <s-table ref="table" :columns="columns" :data="loadData" :alert="options.alert" :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :pagination="{
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'], 
          showSizeChanger: true, 
          pageSize: 20, 
          showTotal: (total) => `共 ${total} 条` 
        }"
      >
        <span slot="orderCodeLink" slot-scope="text, record">
          <a @click="showDetail(record)">{{ text }}</a>
        </span>
        <template slot="operator" >
          <a-button @click="handleAdd" icon="plus" type="primary">新增</a-button>
          <a-button @click="handleImport" icon="upload" type="primary" style="margin-left: 10px">导入</a-button>
          <a-button @click="handleScanCode" icon="scan" type="primary" style="margin-left: 10px">扫码新增</a-button>
          <a-button 
            type="primary" 
            icon="download" 
            @click="handleExport"
            title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
            style="margin-left: 10px"
          >
            导出全部
          </a-button>
          <a-button @click="handleExportSelected" icon="download" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            选择导出
          </a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
             @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a-dropdown>
            <a class="ant-dropdown-link">
              更多 <a-icon type="down" />
            </a>
            <a-menu slot="overlay">
              <a-menu-item v-if="canEditInbound(record)">
                <a @click="$refs.editForm.edit(record)">编辑</a>
              </a-menu-item>
              <a-menu-item v-if="canStartSorting(record)">
                <a-popconfirm placement="topRight" title="开始分拣后将占用播种墙格口，确定？" @confirm="() => startSorting(record)">
                  <a>开始分拣</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="canCancelSorting(record)">
                <a-popconfirm placement="topRight" title="取消分拣将释放格口并清空已确认投放量，确定？" @confirm="() => cancelSorting(record)">
                  <a>取消分拣</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="canAuditInbound(record)">
                <a-popconfirm placement="topRight" title="确认审核当前单据？" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="canUnAuditInbound(record)">
                <a-popconfirm placement="topRight" title="确认反审核当前单据？" @confirm="() => unAudit(record)">
                  <a>反审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item>
                <a-popconfirm placement="topRight" title="确认删除？" @confirm="() => singleDelete(record)">
                  <a>删除</a>
                </a-popconfirm>
              </a-menu-item>
            </a-menu>
          </a-dropdown>
        </span>
        <span slot="status" slot-scope="text">
          <a-tag :color="inboundStatusMeta(text).color">{{ inboundStatusMeta(text).label }}</a-tag>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <scan-code-form ref="scanCodeForm" @ok="handleOk" />
      <!-- 明细抽屉 -->
      <a-drawer
        title="播种墙入库明细"
        placement="right"
        width="50%"
        :visible="detailVisible"
        @close="detailVisible = false"
      >
        <div v-if="currentRecord">
          <a-descriptions title="入库单信息" bordered>
            <a-descriptions-item label="入库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="入库类型">{{ currentRecord.inboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="供应商">{{ currentRecord.supplier || '无' }}</a-descriptions-item>
            <a-descriptions-item label="入库日期">{{ currentRecord.inboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ inboundStatusMeta(currentRecord.status).label }}</a-descriptions-item>
            <a-descriptions-item label="创建人">{{ currentRecord.createdUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出入库操作人">{{ currentRecord.operateUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
            <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
          </a-descriptions>
          
          <a-divider>明细列表</a-divider>
          <a-table :columns="detailColumns" :data-source="currentRecord.details" rowKey="id" :pagination="false">
            <span slot="quantity" slot-scope="text">{{ text }}</span>
          </a-table>
        </div>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsSowingWallInboundPage, wcsSowingWallInboundDelete, wcsSowingWallInboundExport, wcsSowingWallInboundExportSelected, wcsSowingWallInboundEdit, wcsSowingWallInboundAudit, wcsSowingWallInboundUnAudit, wcsSowingWallInboundStartSorting, wcsSowingWallInboundCancelSorting } from '@/api/modular/wcs/WcsSowingWallInbound'
  import importForm from './importForm'
  import editForm from './editForm'
  import scanCodeForm from './scanCodeForm'

  export default {
    name: 'SowingWallInboundList',
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm,
      scanCodeForm
    },

    data() {
      return {
        hasSearched: false,
        queryParam: {},
        columns: [
          {
            title: '入库单号',
            dataIndex: 'orderCode',
            scopedSlots: { customRender: 'orderCodeLink' }
          },
          {
            title: '新增时间',
            dataIndex: 'createdTime'
          },
          {
            title: '创建人',
            dataIndex: 'createdUserName'
          },
          {
            title: '出入库操作人',
            dataIndex: 'operateUserName'
          },
          {
            title: '单据状态',
            dataIndex: 'status',
            scopedSlots: { customRender: 'status' }
          },
          {
            title: '总数量',
            dataIndex: 'totalQuantity'
          },
          {
            title: '备注',
            dataIndex: 'remark'
          },
          {
            title: '操作',
            dataIndex: 'action',
            scopedSlots: { customRender: 'action' },
            width: 180
          }
        ],
        loadData(parameter) {
          this.hasSearched = true
          parameter = Object.assign(parameter, this.queryParam)
          return wcsSowingWallInboundPage(parameter).then(res => {
            if (res.success && res.data) {
              if (res.data.rows) {
                res.data.rows = res.data.rows.map(record => {
                  // 保留原始的details数组
                  const originalDetails = record.details
                  // 从details数组中提取库位信息
                  let locationCode = record.locationCode
                  let locationName = record.locationName
                  let area = record.area
                  
                  if (originalDetails && originalDetails.length > 0) {
                    const detail = originalDetails[0]
                    locationCode = detail.locationCode || record.locationCode
                    locationName = detail.locationName || record.locationName
                    area = detail.area || record.area
                  }
                  
                  // 构建返回结果
                  const result = {
                    ...record,
                    orderCode: record.orderNo,
                    totalQuantity: record.totalQuantity,
                    locationCode: locationCode,
                    locationName: locationName,
                    area: area,
                    details: originalDetails // 保留原始details数组
                  }
                  return result
                })
              }
              return res.data
            }
          })
        },
        selectedRowKeys: [],
        options: {
          alert: {
            show: true,
            clear: () => { this.selectedRowKeys = [] }
          },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: (selectedRowKeys, selectedRows) => {
              this.selectedRowKeys = selectedRowKeys
            }
          }
        },
        // 明细抽屉相关
        detailVisible: false,
        currentRecord: null,
        detailColumns: [
          {
            title: '物料编码',
            dataIndex: 'materialCode'
          },
          {
            title: '物料名称',
            dataIndex: 'materialName'
          },
          {
            title: '规格',
            dataIndex: 'specification'
          },
          {
            title: '播种墙槽位',
            dataIndex: 'sowingWallSlot'
          },
          {
            title: '库位编码',
            dataIndex: 'locationCode'
          },
          {
            title: '数量',
            dataIndex: 'quantity'
          },
          {
            title: '已确认投放',
            dataIndex: 'sortedQuantity'
          },
          {
            title: '单位',
            dataIndex: 'unit'
          },
          {
            title: '批次号',
            dataIndex: 'batchNo'
          },
          {
            title: '备注',
            dataIndex: 'remark'
          }
        ]
      }
    },
    methods: {
      inboundStatusMeta (status) {
        const s = status === undefined || status === null ? '' : String(status)
        if (s === '1' || s === '已审核') return { label: '已审核', color: 'green' }
        if (s === '分拣中') return { label: '分拣中', color: 'blue' }
        if (s === '分拣完成') return { label: '分拣完成', color: 'cyan' }
        return { label: '待处理', color: 'orange' }
      },
      canAuditInbound (record) {
        const s = record.status
        if (s === '1' || s === '已审核') return false
        if (s === '分拣中') return false
        return s === '0' || s === '待处理' || s === '分拣完成'
      },
      canUnAuditInbound (record) {
        const s = record.status
        return s === '1' || s === '已审核'
      },
      canEditInbound (record) {
        const s = record.status
        return s === '0' || s === '待处理'
      },
      canStartSorting (record) {
        const s = record.status
        return s === '0' || s === '待处理'
      },
      canCancelSorting (record) {
        return record.status === '分拣中'
      },
      startSorting (record) {
        wcsSowingWallInboundStartSorting({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success('已开始分拣')
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '操作失败')
          }
        }).catch((err) => {
          this.$message.error(err.message || '请求失败')
        })
      },
      cancelSorting (record) {
        wcsSowingWallInboundCancelSorting({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success('已取消分拣')
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '操作失败')
          }
        }).catch((err) => {
          this.$message.error(err.message || '请求失败')
        })
      },
      handleAdd() {
        this.$refs.editForm.add()
      },
      handleScanCode() {
        this.$refs.scanCodeForm.show()
      },
      // 显示明细
      showDetail(record) {
        this.currentRecord = record
        this.detailVisible = true
      },
      handleImport() {
        this.$refs.importForm.show()
      },
      handleExport() {
        if (!this.hasSearched) {
          this.$message.warning('请先点击查询按钮筛选数据')
          return
        }
        wcsSowingWallInboundExport(this.queryParam).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙入库_${new Date().getTime()}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
        })
      },
      handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请选择要导出的数据')
          return
        }
        wcsSowingWallInboundExportSelected({ ids: this.selectedRowKeys }).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙入库_${new Date().getTime()}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
        })
      },
      batchDelete() {
        this.$confirm({
          title: '确认删除',
          content: '确定要删除选中的记录吗？',
          okText: '确定',
          cancelText: '取消',
          onOk: () => {
            const paramIds = this.selectedRowKeys.map((d) => ({ id: d }))
            wcsSowingWallInboundDelete(paramIds).then((res) => {
              if (res.success) {
                this.$message.success('删除成功')
                this.$refs.table.refresh()
              } else {
                this.$message.error('删除失败：' + res.message)
              }
            }).catch((err) => {
              this.$message.error('删除错误：' + err.message)
            })
          }
        })
      },
      singleDelete(record) {
        wcsSowingWallInboundDelete([{ id: record.id }]).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        })
      },
      handleOk() {
        this.$refs.table.refresh()
      },
      // 审核
      audit(record) {
        const auditData = {
          id: record.id
        }
        wcsSowingWallInboundAudit(auditData).then((res) => {
          if (res.success) {
            this.$message.success('审核成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('审核失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('审核错误：' + err.message)
        })
      },

      // 反审核
      unAudit(record) {
        const auditData = {
          id: record.id
        }
        wcsSowingWallInboundUnAudit(auditData).then((res) => {
          if (res.success) {
            this.$message.success('反审核成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('反审核失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('反审核错误：' + err.message)
        })
      }
    }
  }
</script>