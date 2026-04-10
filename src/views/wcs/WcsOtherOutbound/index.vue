<template>
  <div>
    <x-card >
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="出库单号">
                <a-input v-model="queryParam.orderCode" allow-clear placeholder="请输入出库单号" />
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
          pageSizeOptions: ['10', '50', '100', '200', '500'], 
          showSizeChanger: true, 
          pageSize: 10, 
          showTotal: (total) => `共 ${total} 条` 
        }"
      >
        <span slot="orderCodeLink" slot-scope="text, record">
          <a @click="showDetail(record)">{{ text }}</a>
        </span>
        <template slot="operator" >
          <a-button @click="handleAdd" icon="plus" type="primary">新增</a-button>
          <a-button @click="handleImport" icon="upload" type="primary" style="margin-left: 10px">导入</a-button>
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
              <a-menu-item>
                <a @click="$refs.editForm.edit(record)">编辑</a>
              </a-menu-item>
              <a-menu-item v-if="!isAudited(record.status)">
                <a-popconfirm placement="topRight" title="确认审核当前单据？" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-else>
                <a-popconfirm placement="topRight" title="确认反审核当前单据？" @confirm="() => unAudit(record)">
                  <a>反审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="isAudited(record.status)">
                <a-popconfirm placement="topRight" title="按明细向堆垛机重新下发任务（需 Modbus 已启用）？" @confirm="() => redispatchStacker(record)">
                  <a>重新下发堆垛任务</a>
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
          <a-tag :color="isAudited(text) ? 'green' : 'red'">{{ isAudited(text) ? '已审核' : '未审核' }}</a-tag>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <!-- 明细抽屉 -->
      <a-drawer
        title="出库明细"
        placement="right"
        width="50%"
        :visible="detailVisible"
        :destroyOnClose="true"
        @close="detailVisible = false"
      >
        <a-spin :spinning="detailLoading">
        <div v-if="currentRecord">
          <a-descriptions title="出库单信息" bordered>
            <a-descriptions-item label="出库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="出库类型">{{ currentRecord.outboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="客户">{{ currentRecord.customer || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出库日期">{{ currentRecord.outboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ isAudited(currentRecord.status) ? '已审核' : '未审核' }}</a-descriptions-item>
            <a-descriptions-item label="创建人">{{ currentRecord.createdUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出入库操作人">{{ currentRecord.operateUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
            <a-descriptions-item label="描述" :span="2">{{ currentRecord.description || '无' }}</a-descriptions-item>
            <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
          </a-descriptions>
          
          <a-divider>明细列表</a-divider>
          <a-table :columns="detailColumns" :data-source="currentRecord.details" rowKey="id" :pagination="false">
            <span slot="quantity" slot-scope="text">{{ text }}</span>
            <span slot="detailReturnSlot" slot-scope="text, row">
              <a-button
                v-if="isAudited(currentRecord.status) && row.isPartialOutbound"
                type="link"
                size="small"
                @click="dispatchReturnToSlot(row)"
              >送回原库位</a-button>
              <span v-else style="color: #999;">—</span>
            </span>
          </a-table>
        </div>
        </a-spin>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsOtherOutboundPage, wcsOtherOutboundDelete, wcsOtherOutboundExport, wcsOtherOutboundExportSelected, wcsOtherOutboundAudit, wcsOtherOutboundUnAudit, wcsOtherOutboundGetById, wcsOtherOutboundDispatchReturnToSlot, wcsOtherOutboundRedispatchStackerTasks } from '@/api/modular/wcs/WcsOtherOutbound'
  import importForm from './importForm'
  import editForm from './editForm'

  export default {
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm
    },

    data() {
      return {
        hasSearched: false,
        queryParam: {},
        columns: [
          {
            title: '出库单号',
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
          return wcsOtherOutboundPage(Object.assign(parameter, this.queryParam)).then((res) => {
            // 处理后端返回的数据结构，将details数组中的数据展开到主对象
            const data = res.data
            if (data.rows) {
              data.rows = data.rows.map(record => {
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
            return data
          })
        },
        selectedRowKeys: [],
        selectedRows: [],
        options: {
          alert: { show: true, clear: () => { this.selectedRowKeys = [] } },
          rowSelection: {
            selectedRowKeys: this.selectedRowKeys,
            onChange: this.onSelectChange
          }
        },
        // 明细抽屉相关
        detailVisible: false,
        detailLoading: false,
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
            title: '库位编码',
            dataIndex: 'locationCode'
          },
          {
            title: '数量',
            dataIndex: 'quantity'
          },
          {
            title: '当前库位库存',
            dataIndex: 'locationInventoryQuantity'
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
          },
          {
            title: '操作',
            key: 'returnAction',
            width: 120,
            scopedSlots: { customRender: 'detailReturnSlot' }
          }
        ]
      }
    },



    methods: {
      isAudited (status) {
        return status === '已审核' || status === '1'
      },
      handleAdd() {
        this.$refs.editForm.add()
      },

      // 显示明细（拉取详情以带出部分出库、库存等字段）
      async showDetail (record) {
        this.detailVisible = true
        this.detailLoading = true
        this.currentRecord = null
        try {
          const res = await wcsOtherOutboundGetById({ id: record.id })
          if (res.success && res.data) {
            const d = res.data
            this.currentRecord = {
              ...d,
              orderCode: d.orderNo || d.orderCode,
              details: d.details || []
            }
          } else {
            this.currentRecord = { ...record, orderCode: record.orderNo || record.orderCode, details: record.details || [] }
          }
        } catch (e) {
          this.currentRecord = { ...record, orderCode: record.orderNo || record.orderCode, details: record.details || [] }
          this.$message.warning('加载详情失败，已显示列表缓存数据')
        } finally {
          this.detailLoading = false
        }
      },

      async dispatchReturnToSlot (row) {
        if (!row || !row.id) return
        this.detailLoading = true
        try {
          const res = await wcsOtherOutboundDispatchReturnToSlot({ id: row.id })
          if (res.success) {
            this.$message.success(res.message || '已下发送回原库位任务')
            if (this.currentRecord && this.currentRecord.id) {
              const r = await wcsOtherOutboundGetById({ id: this.currentRecord.id })
              if (r.success && r.data) {
                const d = r.data
                this.currentRecord = { ...d, orderCode: d.orderNo || d.orderCode, details: d.details || [] }
              }
            }
          } else {
            this.$message.error(res.message || '下发失败')
          }
        } catch (e) {
          this.$message.error((e && e.message) || '下发失败')
        } finally {
          this.detailLoading = false
        }
      },

      handleImport() {
        this.$refs.importForm.show()
      },

      async handleExport() {
          this.confirmLoading = true
          const response = await wcsOtherOutboundExport(this.queryParam)
          
          this.downloadFile(response, `其它出库数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.confirmLoading = true
        const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
        const response = await wcsOtherOutboundExportSelected(paramIds)
        this.downloadFile(response, `其他出库数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
      },

      downloadFile(response, fileName) {
        const blob = new Blob([response.data], {
          type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
        URL.revokeObjectURL(url)
        this.confirmLoading = false
        this.$message.success('导出成功')
      },

      singleDelete(record) {
        const param = [{ 'id': record.id }]
        this.wcsOtherOutboundDelete(param)
      },

      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        this.wcsOtherOutboundDelete(paramIds)
      },

      wcsOtherOutboundDelete(param) {
        wcsOtherOutboundDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.clearRefreshSelected()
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
      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      },

      // 审核
      audit(record) {
        const auditData = {
          id: record.id
        }
        wcsOtherOutboundAudit(auditData).then((res) => {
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
        const unAuditData = {
          id: record.id
        }
        wcsOtherOutboundUnAudit(unAuditData).then((res) => {
          if (res.success) {
            this.$message.success('反审核成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('反审核失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('反审核错误：' + err.message)
        })
      },

      redispatchStacker (record) {
        wcsOtherOutboundRedispatchStackerTasks({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success(res.message || '已重新下发堆垛任务')
          } else {
            this.$message.error(res.message || '下发失败')
          }
        }).catch((err) => {
          this.$message.error((err && err.message) || '下发失败')
        })
      }
    }
  }
</script>

<style lang="less">
  .table-operator {
    margin-bottom: 18px;
  }

  button {
    margin-right: 8px;
  }
</style>
