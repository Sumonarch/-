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
              <a-menu-item v-if="record.status === '0'">
                <a-popconfirm placement="topRight" title="确认审核当前单据？" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-else>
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
          <a-tag :color="text === '1' ? 'green' : 'red'">{{ text === '1' ? '已审核' : '未审核' }}</a-tag>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <!-- 明细抽屉 -->
      <a-drawer
        title="播种墙出库明细"
        placement="right"
        width="50%"
        :visible="detailVisible"
        @close="detailVisible = false"
      >
        <div v-if="currentRecord">
          <a-descriptions title="出库单信息" bordered>
            <a-descriptions-item label="出库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="出库类型">{{ currentRecord.outboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="客户">{{ currentRecord.customer || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出库日期">{{ currentRecord.outboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ currentRecord.status === '1' ? '已审核' : '未审核' }}</a-descriptions-item>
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
  import { wcsSowingWallOutboundPage, wcsSowingWallOutboundDelete, wcsSowingWallOutboundExport, wcsSowingWallOutboundExportSelected, wcsSowingWallOutboundEdit, wcsSowingWallOutboundAudit, wcsSowingWallOutboundUnAudit } from '@/api/modular/wcs/WcsSowingWallOutbound'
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
          return wcsSowingWallOutboundPage(parameter).then(res => {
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
      handleAdd() {
        this.$refs.editForm.add()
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
        wcsSowingWallOutboundExport(this.queryParam).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙出库_${new Date().getTime()}.xlsx`
          link.click()
          window.URL.revokeObjectURL(url)
        })
      },
      handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请选择要导出的数据')
          return
        }
        wcsSowingWallOutboundExportSelected({ ids: this.selectedRowKeys }).then(res => {
          const blob = new Blob([res], { type: 'application/vnd.ms-excel' })
          const url = window.URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = `播种墙出库_${new Date().getTime()}.xlsx`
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
            wcsSowingWallOutboundDelete({ ids: this.selectedRowKeys }).then((res) => {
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
        wcsSowingWallOutboundDelete({ ids: [record.id] }).then((res) => {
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
        wcsSowingWallOutboundAudit(auditData).then((res) => {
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
        wcsSowingWallOutboundUnAudit(auditData).then((res) => {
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
