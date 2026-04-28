<template>
  <div>
    <a-alert
      type="info"
      style="margin-bottom: 12px"
      show-icon
      message="标准出库（无播种墙聚合）"
      description="单列订单：请先「审核」确认需求与扣账；再勾选「生成波次」仅增加波次编组（出库单不消失，波次为另一套作业单、见「出库波次」）。用于立库到货后按订单/门店/客户分拣到格口；分拣完成再打包发货。走播种墙全程建单请用「播种墙出库单」。"
    />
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
    <a-card :bordered="false" class="wcs-other-outbound-list">
      <s-table
        ref="table"
        :columns="columns"
        :data="loadData"
        :alert="options.alert"
        :rowKey="(record) => record.id"
        :rowSelection="options.rowSelection"
        :scroll="{ x: 1980 }"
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
          <a-button
            icon="apartment"
            type="primary"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0 || !createWaveEligible"
            :loading="createWaveLoading"
            @click="handleCreateWave"
          >
            生成波次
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
              <a-menu-item v-if="!isAudited(record.status) && !isShipped(record.status) && !isCompleted(record.status)">
                <a-popconfirm placement="topRight" title="确认审核？将扣减库存并入队堆垛出库（立库为整箱下架）。" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="isAudited(record.status) && !isShipped(record.status) && !isCompleted(record.status)">
                <a-popconfirm placement="topRight" title="确认反审核当前单据？" @confirm="() => unAudit(record)">
                  <a>反审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="isAudited(record.status) && !isShipped(record.status) && !isCompleted(record.status)">
                <a @click="showShipmentModal(record)">发货确认</a>
              </a-menu-item>
              <a-menu-item v-if="isShipped(record.status) && !isCompleted(record.status)">
                <a-popconfirm placement="topRight" title="确认完成出库？" @confirm="() => completeOutbound(record)">
                  <a>完成出库</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="showRedispatchStacker(record)">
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
        <span slot="status" slot-scope="text, record" class="wcs-other-outbound-status-cell">
          <a-tag :color="getStatusColor(text)">{{ text && text !== '0' ? text : '待审核' }}</a-tag>
          <template v-if="hasStackerDispatchError(record)">
            <a-tooltip :title="record.stackerDispatchError">
              <a-tag color="orange">堆垛异常</a-tag>
            </a-tooltip>
            <a-popconfirm
              v-if="showRedispatchStacker(record)"
              placement="topRight"
              title="按明细向堆垛机重新下发任务（需 Modbus 已启用）？"
              @confirm="() => redispatchStacker(record)"
            >
              <a class="stacker-redispatch-link">重新下发</a>
            </a-popconfirm>
          </template>
        </span>
      </s-table>
      <import-form ref="importForm" @ok="handleOk" />
      <edit-form ref="editForm" @ok="handleOk" />
      <!-- 发货确认模态框 -->
      <a-modal
        title="发货确认"
        :visible="shipmentVisible"
        @ok="handleShipment"
        @cancel="shipmentVisible = false"
        :confirmLoading="confirmLoading"
        width="700px"
      >
        <a-form :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
          <a-form-item label="物流单号">
            <a-input
              v-model="shipmentData.logisticsNo"
              placeholder="请输入物流单号"
            />
          </a-form-item>
          <a-form-item label="物流公司">
            <a-input
              v-model="shipmentData.logisticsCompany"
              placeholder="请输入物流公司"
            />
          </a-form-item>
          <a-form-item label="收货地址">
            <a-textarea
              v-model="shipmentData.shippingAddress"
              placeholder="请输入收货地址"
              :rows="2"
            />
          </a-form-item>
          <a-form-item label="收货人">
            <a-input
              v-model="shipmentData.receiver"
              placeholder="请输入收货人"
            />
          </a-form-item>
          <a-form-item label="收货人电话">
            <a-input
              v-model="shipmentData.receiverPhone"
              placeholder="请输入收货人电话"
            />
          </a-form-item>
        </a-form>
      </a-modal>
      <!-- 明细抽屉 -->
      <a-drawer
        title="出库明细"
        placement="right"
        width="min(90vw, 1180px)"
        wrap-class-name="wcs-other-outbound-detail-drawer"
        :visible="detailVisible"
        :destroyOnClose="true"
        @close="detailVisible = false"
      >
        <a-spin :spinning="detailLoading">
        <div v-if="currentRecord">
          <a-alert
            type="info"
            show-icon
            class="wcs-other-outbound-detail-alert"
            message="立库出库流程"
            description="审核后堆垛按库位下发出库（整箱到出库口）→ 现场按单据拣货。物料档案可维护标准箱规以便整箱倍数提示。"
          />
          <a-descriptions title="出库单信息" bordered :column="2" size="small" class="wcs-other-outbound-detail-desc">
            <a-descriptions-item label="出库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="出库类型">{{ currentRecord.outboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="客户">{{ currentRecord.customer || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出库日期">{{ currentRecord.outboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ currentRecord.status }}</a-descriptions-item>
            <a-descriptions-item v-if="hasStackerDispatchError(currentRecord)" label="堆垛下发" :span="2">
              <a-tag color="orange">异常</a-tag>
              <span style="margin-left: 8px">{{ currentRecord.stackerDispatchError }}</span>
              <a-popconfirm
                v-if="showRedispatchStacker(currentRecord)"
                placement="topRight"
                title="按明细向堆垛机重新下发任务（需 Modbus 已启用）？"
                @confirm="() => redispatchStacker(currentRecord)"
              >
                <a-button type="link" size="small" style="padding: 0; margin-left: 8px">重新下发堆垛任务</a-button>
              </a-popconfirm>
            </a-descriptions-item>
            <a-descriptions-item label="创建人">{{ currentRecord.createdUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="出库操作人">{{ currentRecord.operateUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="审核人" v-if="currentRecord.auditUserName">
              {{ currentRecord.auditUserName }}
            </a-descriptions-item>
            <a-descriptions-item label="审核时间" v-if="currentRecord.auditTime">
              {{ currentRecord.auditTime }}
            </a-descriptions-item>
            <a-descriptions-item label="审核备注" v-if="currentRecord.auditRemark" :span="2">
              {{ currentRecord.auditRemark }}
            </a-descriptions-item>
            <a-descriptions-item label="发货人" v-if="currentRecord.shipmentUserName">
              {{ currentRecord.shipmentUserName }}
            </a-descriptions-item>
            <a-descriptions-item label="发货时间" v-if="currentRecord.shipmentTime">
              {{ currentRecord.shipmentTime }}
            </a-descriptions-item>
            <a-descriptions-item label="物流公司" v-if="currentRecord.logisticsCompany">
              {{ currentRecord.logisticsCompany }}
            </a-descriptions-item>
            <a-descriptions-item label="物流单号" v-if="currentRecord.logisticsNo">
              {{ currentRecord.logisticsNo }}
            </a-descriptions-item>
            <a-descriptions-item label="收货地址" v-if="currentRecord.shippingAddress" :span="2">
              {{ currentRecord.shippingAddress }}
            </a-descriptions-item>
            <a-descriptions-item label="收货人" v-if="currentRecord.receiver">
              {{ currentRecord.receiver }}
            </a-descriptions-item>
            <a-descriptions-item label="收货人电话" v-if="currentRecord.receiverPhone">
              {{ currentRecord.receiverPhone }}
            </a-descriptions-item>
            <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
            <a-descriptions-item label="描述" :span="2">{{ currentRecord.description || '无' }}</a-descriptions-item>
            <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
          </a-descriptions>
          
          <a-divider class="wcs-other-outbound-detail-divider">明细列表</a-divider>
          <a-table
            class="wcs-other-outbound-detail-table"
            size="small"
            :columns="detailColumns"
            :data-source="currentRecord.details"
            rowKey="id"
            :pagination="false"
            :scroll="{ x: detailTableScrollX }"
          >
            <span slot="quantity" slot-scope="text">{{ text }}</span>
            <span slot="detailReturnSlot" slot-scope="text, row">
              <template v-if="isAudited(currentRecord.status) && row.allowReturnRemainder && row.isStackerMappedLocation">
                <span v-if="row.returnToOriginalSlotAt" style="color: #52c41a;">
                  已回库 {{ formatReturnSlotTime(row.returnToOriginalSlotAt) }}
                  <template v-if="row.returnRemainderLocationCode"> → {{ row.returnRemainderLocationCode }}</template>
                </span>
                <span v-else style="color: #999;">—</span>
              </template>
              <span v-else-if="row.allowReturnRemainder" style="color: #999;">非立库</span>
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
  import { wcsOtherOutboundPage, wcsOtherOutboundDelete, wcsOtherOutboundExport, wcsOtherOutboundExportSelected, wcsOtherOutboundAudit, wcsOtherOutboundUnAudit, wcsOtherOutboundGetById, wcsOtherOutboundRedispatchStackerTasks, wcsOtherOutboundConfirmShipment, wcsOtherOutboundCompleteOutbound, wcsOtherOutboundCreateWave } from '@/api/modular/wcs/WcsOtherOutbound'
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
        confirmLoading: false,
        createWaveLoading: false,
        columns: [
          {
            title: '出库单号',
            dataIndex: 'orderCode',
            width: 200,
            className: 'wcs-other-outbound-td-order',
            scopedSlots: { customRender: 'orderCodeLink' }
          },
          {
            title: '单据状态',
            dataIndex: 'status',
            width: 268,
            className: 'wcs-other-outbound-td-status',
            scopedSlots: { customRender: 'status' }
          },
          {
            title: '播种波次',
            dataIndex: 'waveCode',
            width: 160,
            ellipsis: true,
            customRender: (text) => (text && String(text).trim() ? text : '—')
          },
          {
            title: '出库类型',
            dataIndex: 'outboundType',
            width: 120
          },
          {
            title: '客户',
            dataIndex: 'customer',
            width: 160
          },
          {
            title: '总数量',
            dataIndex: 'totalQuantity',
            width: 100
          },
          {
            title: '物流单号',
            dataIndex: 'logisticsNo',
            width: 160
          },
          {
            title: '备注',
            dataIndex: 'remark',
            width: 180
          },
          {
            title: '新增时间',
            dataIndex: 'createdTime',
            width: 170
          },
          {
            title: '创建人',
            dataIndex: 'createdUserName',
            width: 100
          },
          {
            title: '出库操作人',
            dataIndex: 'operateUserName',
            width: 100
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
                  const codes = [...new Set(originalDetails.map(d => d.locationCode).filter(Boolean))]
                  if (codes.length > 1) {
                    locationCode = `${codes[0]} 等${codes.length}个库位`
                  } else if (codes.length === 1) {
                    locationCode = codes[0]
                  } else {
                    const detail = originalDetails[0]
                    locationCode = detail.locationCode || record.locationCode
                  }
                  const detail0 = originalDetails[0]
                  locationName = detail0.locationName || record.locationName
                  area = detail0.area || record.area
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
        // 发货确认模态框
        shipmentVisible: false,
        currentShipmentRecord: null,
        shipmentData: {
          logisticsNo: '',
          logisticsCompany: '',
          shippingAddress: '',
          receiver: '',
          receiverPhone: ''
        }
      }
    },

    computed: {
      /** 与「其它入库」详情明细表一致；已审核且存在可回库语义时再追加操作列（只读状态，不含下发按钮） */
      showDetailReturnColumn () {
        if (!this.currentRecord || !this.isAudited(this.currentRecord.status)) return false
        return (this.currentRecord.details || []).some((row) => row.allowReturnRemainder)
      },
      detailColumns () {
        const cols = [
          {
            title: '物料编码',
            dataIndex: 'materialCode',
            width: 128
          },
          {
            title: '物料名称',
            dataIndex: 'materialName',
            width: 200
          },
          {
            title: '规格',
            dataIndex: 'specification',
            width: 140
          },
          {
            title: '库位编码',
            dataIndex: 'locationCode',
            width: 148
          },
          {
            title: '拣货托盘',
            dataIndex: 'pickPalletCode',
            width: 148,
            customRender: (t) => (t != null && String(t).trim() !== '' ? t : '—')
          },
          {
            title: '数量',
            dataIndex: 'quantity',
            width: 88,
            align: 'right'
          },
          {
            title: '箱规',
            dataIndex: 'piecesPerCarton',
            width: 88,
            align: 'right',
            customRender: (t) => (t != null && t !== '' ? t : '—')
          },
          {
            title: '单位',
            dataIndex: 'unit',
            width: 72
          },
          {
            title: '批次号',
            dataIndex: 'batchNo',
            width: 128
          },
          {
            title: '备注',
            dataIndex: 'remark',
            width: 168
          }
        ]
        if (this.showDetailReturnColumn) {
          cols.push({
            title: '操作',
            key: 'returnAction',
            width: 248,
            fixed: 'right',
            scopedSlots: { customRender: 'detailReturnSlot' }
          })
        }
        return cols
      },
      /** 列宽合计，略大于各列 width 之和，保证横向滚动留白 */
      detailTableScrollX () {
        return this.showDetailReturnColumn ? 1600 : 1360
      },
      /** 已审核时可生成波次（仅写波次关联，不把本单从出库单移走） */
      createWaveEligible () {
        const rows = this.selectedRows || []
        if (!rows.length) return false
        return rows.every((r) => this.isAudited(r.status))
      }
    },

    methods: {
      isPendingOutbound (record) {
        const s = record && record.status
        return s === '待处理' || s === '0'
      },
      isAudited (status) {
        return status === '已审核' || status === '1'
      },
      isShipped (status) {
        return status === '已发货'
      },
      isCompleted (status) {
        return status === '已完成'
      },
      getStatusColor (status) {
        if (!status || status === '0') return 'default'
        if (status === '已审核' || status === '1') return 'green'
        if (status === '已发货') return 'blue'
        if (status === '已完成') return 'purple'
        return 'red'
      },
      /** 有堆垛下发异常且已审核时可重新下发 */
      showRedispatchStacker (record) {
        if (!record || !this.hasStackerDispatchError(record)) return false
        return this.isAudited(record.status)
      },
      hasStackerDispatchError (record) {
        const t = record && record.stackerDispatchError
        return !!(t && String(t).trim())
      },
      handleAdd() {
        this.$refs.editForm.add()
      },

      formatReturnSlotTime (v) {
        if (!v) return ''
        const s = String(v)
        return s.length >= 16 ? s.slice(0, 16).replace('T', ' ') : s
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

      handleCreateWave () {
        if (!this.selectedRowKeys.length) {
          this.$message.warning('请先勾选待处理的出库单')
          return
        }
        if (!this.createWaveEligible) {
          this.$message.warning('仅「已审核」状态的出库单可生成播种波次（须先审核再走分拣编组）。')
          return
        }
        const that = this
        this.$confirm({
          title: '生成播种出库波次',
          content: `将为选中的 ${this.selectedRowKeys.length} 张已审核出库单生成同一波次号，并登记波次主数据；出库单仍保留在本列表，可在「出库波次」查看波次作业。是否继续？`,
          okText: '确定',
          cancelText: '取消',
          onOk () {
            return that.submitCreateWave()
          }
        })
      },

      async submitCreateWave () {
        this.createWaveLoading = true
        try {
          const res = await wcsOtherOutboundCreateWave({
            outboundOrderIds: this.selectedRowKeys
          })
          if (res.success && res.data) {
            const w = res.data.waveCode || res.data.WaveCode || ''
            this.$message.success((res.message || '已生成波次') + (w ? ` 波次号：${w}` : ''))
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error(res.message || '生成波次失败')
          }
        } catch (e) {
          this.$message.error((e && e.message) || '生成波次失败')
        } finally {
          this.createWaveLoading = false
        }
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
            this.$refs.table.refresh()
            if (this.currentRecord && this.currentRecord.id === record.id) {
              this.currentRecord.stackerDispatchError = null
            }
          } else {
            this.$message.error(res.message || '下发失败')
          }
        }).catch((err) => {
          this.$message.error((err && err.message) || '下发失败')
        })
      },
      // 显示发货确认模态框
      showShipmentModal (record) {
        this.currentShipmentRecord = record
        this.shipmentData = {
          logisticsNo: record.logisticsNo || '',
          logisticsCompany: record.logisticsCompany || '',
          shippingAddress: record.shippingAddress || '',
          receiver: record.receiver || '',
          receiverPhone: record.receiverPhone || ''
        }
        this.shipmentVisible = true
      },
      // 处理发货确认
      handleShipment () {
        this.confirmLoading = true
        wcsOtherOutboundConfirmShipment({
          id: this.currentShipmentRecord.id,
          ...this.shipmentData
        }).then((res) => {
          if (res.success) {
            this.$message.success('发货确认成功')
            this.shipmentVisible = false
            this.$refs.table.refresh()
          } else {
            this.$message.error('发货确认失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('发货确认错误：' + err.message)
        }).finally(() => {
          this.confirmLoading = false
        })
      },
      // 完成出库
      completeOutbound (record) {
        this.confirmLoading = true
        wcsOtherOutboundCompleteOutbound({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success('完成出库成功')
            this.$refs.table.refresh()
          } else {
            this.$message.error('完成出库失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('完成出库错误：' + err.message)
        }).finally(() => {
          this.confirmLoading = false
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

  .stacker-redispatch-link {
    margin-left: 0;
  }

  .wcs-other-outbound-list {
    .ant-table-thead > tr > th {
      white-space: nowrap;
    }
    .wcs-other-outbound-td-order {
      white-space: nowrap;
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      a {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
    .wcs-other-outbound-td-status {
      vertical-align: middle;
    }
    .wcs-other-outbound-status-cell {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 8px;
      line-height: 1.5;
      white-space: normal;
      word-break: keep-all;
    }
  }

  .wcs-other-outbound-detail-drawer {
    .ant-drawer-body {
      padding: 14px 16px 20px;
    }
  }

  .wcs-other-outbound-detail-alert {
    margin-bottom: 10px;
    font-size: 12px;
    .ant-alert-message {
      font-size: 13px;
    }
    .ant-alert-description {
      font-size: 12px;
      line-height: 1.45;
    }
  }

  .wcs-other-outbound-detail-divider {
    margin: 10px 0 8px;
    font-size: 13px;
  }

  .wcs-other-outbound-detail-desc {
    .ant-descriptions-item-label {
      min-width: 112px;
      width: 18%;
    }
    .ant-descriptions-item-content {
      word-break: break-word;
    }
  }

  .wcs-other-outbound-detail-table {
    font-size: 12px;
    .ant-table-thead > tr > th {
      white-space: nowrap;
      padding: 8px 8px;
    }
    .ant-table-tbody > tr > td {
      padding: 6px 8px;
      vertical-align: top;
    }
  }
</style>
