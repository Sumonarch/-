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
          <a-tag v-if="isBoxInboundMode(record)" color="green" class="inbound-box-tag">箱</a-tag>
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
            style="margin-left: 10px"
            icon="check-circle"
            :disabled="selectedRowKeys.length < 1"
            @click="batchAudit"
          >批量审核</a-button>
          <a-button
            type="primary"
            style="margin-left: 10px"
            :disabled="selectedRowKeys.length < 1"
            title="将所选入库单合并生成一张上架单（一托混装；须入库模式一致且均可创建上架单）"
            @click="openMixedPutaway"
          >混装上架</a-button>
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
              <a-menu-item v-if="showAudit(record.status)">
                <a-popconfirm placement="topRight" title="确认审核当前单据？" @confirm="() => audit(record)">
                  <a>审核</a>
                </a-popconfirm>
              </a-menu-item>
              <a-menu-item v-if="canCreatePutaway(record)">
                <a @click="() => openPutawayCreate(record)">新建上架单</a>
              </a-menu-item>
              <a-menu-item>
                <a @click="() => openPutawayListDrawer(record)">查看上架单</a>
              </a-menu-item>
              <a-menu-item v-if="showUnAudit(record.status)">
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
        <span slot="status" slot-scope="text, record">
          <a-tag :color="inboundListStatusDisplay(record).color">{{ inboundListStatusDisplay(record).text }}</a-tag>
          <template v-if="hasStackerDispatchError(record)">
            <a-tooltip :title="record.stackerDispatchError">
              <a-tag color="orange" style="margin-left: 4px">堆垛异常</a-tag>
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
      <!-- 明细抽屉 -->
      <a-drawer
        title="入库明细"
        placement="right"
        :width="920"
        :visible="detailVisible"
        :destroyOnClose="true"
        @close="detailVisible = false"
      >
        <a-spin :spinning="detailLoading">
        <div v-if="currentRecord">
          <a-alert
            type="info"
            show-icon
            style="margin-bottom: 12px"
            message="入库与上架流程"
            description="审核仅确认入库单；实物上架、库存入账与立库堆垛请在「上架单」中完成：确认上架后执行「执行上架」。"
          />
          <div
            v-if="currentRecord && (isAuditedOnly(currentRecord.status) || currentRecord.status === '入库中' || currentRecord.status === '已入库')"
            style="margin-bottom: 12px"
          >
            <a-button v-if="canCreatePutaway(currentRecord)" type="primary" size="small" @click="openPutawayCreateFromDetail">新建上架单</a-button>
            <a-button size="small" :style="{ marginLeft: canCreatePutaway(currentRecord) ? '8px' : '0' }" @click="openPutawayListDrawer(currentRecord)">查看上架单</a-button>
          </div>
          <a-descriptions title="入库单信息" bordered>
            <a-descriptions-item label="入库单号">{{ currentRecord.orderCode }}</a-descriptions-item>
            <a-descriptions-item label="外部单号">{{ currentRecord.externalOrderNo || '—' }}</a-descriptions-item>
            <a-descriptions-item label="入库类型">{{ currentRecord.inboundType || '无' }}</a-descriptions-item>
            <a-descriptions-item label="供应商">{{ currentRecord.supplier || '无' }}</a-descriptions-item>
            <a-descriptions-item label="入库日期">{{ currentRecord.inboundDate || '无' }}</a-descriptions-item>
            <a-descriptions-item label="状态">{{ inboundListStatusDisplay(currentRecord).text }}</a-descriptions-item>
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
            <a-descriptions-item label="入库操作人">{{ currentRecord.operateUserName || '无' }}</a-descriptions-item>
            <a-descriptions-item label="总数量">{{ currentRecord.totalQuantity || 0 }}</a-descriptions-item>
            <a-descriptions-item label="入库模式">{{ currentRecord.inboundMode || '按SKU' }}</a-descriptions-item>
            <a-descriptions-item label="描述" :span="2">{{ currentRecord.description || '无' }}</a-descriptions-item>
            <a-descriptions-item label="备注" :span="2">{{ currentRecord.remark || '无' }}</a-descriptions-item>
          </a-descriptions>
          
          <a-divider>明细列表</a-divider>

          <template v-if="(currentRecord.inboundMode || '按SKU') === '按箱'">
            <div v-if="currentRecord.boxes && currentRecord.boxes.length">
              <div
                v-for="(box, bi) in currentRecord.boxes"
                :key="box.id || 'box-' + bi"
                style="margin-bottom: 16px;"
              >
                <a-card size="small" :title="'第 ' + (bi + 1) + ' 箱'">
                  <a-descriptions size="small" :column="2" bordered>
                    <a-descriptions-item label="长×宽×高 (cm)">
                      {{ formatBoxLwh(box) }}
                    </a-descriptions-item>
                    <a-descriptions-item label="箱数量">{{ box.boxCount }}</a-descriptions-item>
                    <a-descriptions-item label="系统箱唛">{{ (box.systemCartonLabel && String(box.systemCartonLabel).trim()) ? box.systemCartonLabel : '—' }}</a-descriptions-item>
                    <a-descriptions-item label="外部箱唛">{{ (box.externalCartonLabel && String(box.externalCartonLabel).trim()) ? box.externalCartonLabel : '—' }}</a-descriptions-item>
                  </a-descriptions>
                  <a-table
                    style="margin-top: 8px;"
                    :columns="boxInboundDetailSkuColumns"
                    :data-source="boxDetailSkuRows(box)"
                    rowKey="_rowKey"
                    :pagination="false"
                    size="small"
                  />
                </a-card>
              </div>
            </div>
            <a-empty v-else description="暂无箱明细" style="margin: 24px 0;" />
          </template>

          <div v-else class="inbound-detail-table-wrap">
            <a-table
              :columns="detailColumns"
              :data-source="currentRecord.details"
              rowKey="id"
              :pagination="false"
              size="small"
              bordered
              :scroll="{ x: 960 }"
            >
              <span slot="quantity" slot-scope="text">{{ text }}</span>
            </a-table>
          </div>
        </div>
        </a-spin>
      </a-drawer>

      <putaway-edit-form ref="putawayEditForm" @ok="handleOk" />
      <a-drawer
        title="关联上架单"
        placement="right"
        width="820"
        :visible="putawayListVisible"
        destroyOnClose
        @close="onPutawayListDrawerClose"
      >
        <a-spin :spinning="putawayListLoading">
          <a-table
            :columns="putawayListColumns"
            :data-source="putawayListRows"
            row-key="id"
            :pagination="false"
            size="small"
            :scroll="{ x: 900 }"
            :locale="{ emptyText: '暂无关联上架单' }"
          >
            <span slot="putawayCodeLink" slot-scope="text, record">
              <a @click.stop="openPutawayOrderDetail(record)">{{ text || record.orderNo || '—' }}</a>
            </span>
            <span slot="st" slot-scope="text">
              <a-tag :color="putawayStatusColor(text)">{{ putawayStatusText(text) }}</a-tag>
            </span>
            <span slot="putawayListAction" slot-scope="text, record">
              <template v-if="record.status === '待上架'">
                <a-popconfirm
                  title="确认上架后将入账并占用库位，须已绑定托盘；是否继续？"
                  @confirm="() => auditPutawayInDrawer(record)"
                >
                  <a>确认上架</a>
                </a-popconfirm>
              </template>
              <span v-else>—</span>
            </span>
          </a-table>
        </a-spin>
      </a-drawer>

      <a-drawer
        title="上架单详情"
        placement="right"
        width="65%"
        :z-index="1001"
        :visible="putawayOrderDetailVisible"
        destroyOnClose
        @close="putawayOrderDetailVisible = false"
      >
        <a-spin :spinning="putawayOrderDetailLoading">
          <div v-if="putawayOrderDetail">
            <a-descriptions bordered size="small">
              <a-descriptions-item label="上架单号">{{ putawayOrderDetail.orderCode }}</a-descriptions-item>
              <a-descriptions-item label="入库单号">{{ putawayOrderDetail.inboundOrderNo || '—' }}</a-descriptions-item>
              <a-descriptions-item label="入库模式">{{ putawayOrderDetail.inboundMode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="托盘号">{{ putawayOrderDetail.palletCode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="上架库位">{{ putawayOrderDetail.locationCode || '—' }}</a-descriptions-item>
              <a-descriptions-item label="自动分配">{{ putawayOrderDetail.useAutoLocation ? '是' : '否' }}</a-descriptions-item>
              <a-descriptions-item label="状态">{{ putawayStatusText(putawayOrderDetail.status) }}</a-descriptions-item>
              <a-descriptions-item label="备注" :span="2">{{ putawayOrderDetail.remark || '—' }}</a-descriptions-item>
            </a-descriptions>
            <a-divider>上架明细</a-divider>
            <a-table
              :columns="putawayOrderDetailLineColumns"
              :data-source="putawayOrderDetail.details || []"
              row-key="id"
              :pagination="false"
              size="small"
              :scroll="{ x: 800 }"
            />
          </div>
        </a-spin>
      </a-drawer>
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard, XDown } from '@/components'
  import { wcsOtherInboundPage, wcsOtherInboundDelete, wcsOtherInboundExport, wcsOtherInboundExportSelected, wcsOtherInboundAudit, wcsOtherInboundUnAudit, wcsOtherInboundRedispatchStackerTasks, wcsOtherInboundExecuteWarehouseInbound, wcsOtherInboundGetById, wcsOtherInboundBatchAudit } from '@/api/modular/wcs/WcsOtherInbound'
  import { wcsPutawayOrderPage, wcsPutawayOrderGetById, wcsPutawayOrderAuditPutaway } from '@/api/modular/wcs/WcsPutawayOrder'
  import importForm from './importForm'
  import editForm from './editForm'
  import putawayEditForm from '@/views/wcs/WcsPutawayOrder/editForm'

  export default {
    components: {
      XDown,
      XCard,
      STable,
      importForm,
      editForm,
      putawayEditForm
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
            title: '入库操作人',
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
            title: '未上架/已上架',
            width: 140,
            align: 'center',
            customRender: (text, record) => {
              const s = record.shelvedQuantity != null ? Number(record.shelvedQuantity) : 0
              let u = record.unshelvedQuantity != null ? Number(record.unshelvedQuantity) : NaN
              if (Number.isNaN(u)) {
                const tq = Number(record.totalQuantity) || 0
                u = Math.max(0, tq - s)
              }
              return `${u} / ${s}`
            }
          },
          {
            title: '备注',
            dataIndex: 'remark'
          }
        ],
        loadData(parameter) {
          return wcsOtherInboundPage(Object.assign(parameter, this.queryParam)).then((res) => {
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
        putawayListVisible: false,
        putawayListLoading: false,
        /** 打开「关联上架单」时对应的入库行，用于确认上架后刷新列表 */
        putawayListContextRecord: null,
        putawayListRows: [],
        putawayOrderDetailVisible: false,
        putawayOrderDetailLoading: false,
        putawayOrderDetail: null,
        putawayOrderDetailLineColumns: [
          { title: '物料编码', dataIndex: 'materialCode', width: 120 },
          { title: '类型', dataIndex: 'putawayLineType', width: 88 },
          { title: '上架数量', dataIndex: 'shelvingQuantity', width: 100 },
          { title: '系统箱唛', dataIndex: 'systemCartonLabel', width: 120, customRender: (t) => t || '—' },
          { title: '外部箱唛', dataIndex: 'externalCartonLabel', width: 120, customRender: (t) => t || '—' }
        ],
        putawayListColumns: [
          { title: '上架单号', dataIndex: 'orderCode', width: 168, scopedSlots: { customRender: 'putawayCodeLink' } },
          { title: '入库单号', dataIndex: 'inboundOrderNo', customRender: (t) => t || '—' },
          { title: '入库模式', dataIndex: 'inboundMode', width: 88, customRender: (t) => t || '—' },
          { title: '托盘号', dataIndex: 'palletCode', customRender: (t) => t || '—' },
          { title: '库位', dataIndex: 'locationCode', customRender: (t) => t || '—' },
          { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'st' }, width: 100 },
          { title: '操作', key: 'putawayListAction', width: 100, align: 'center', scopedSlots: { customRender: 'putawayListAction' } }
        ],
        boxInboundDetailSkuColumns: [
          { title: '物料编码', dataIndex: 'materialCode' },
          { title: '物料名称', dataIndex: 'materialName' },
          { title: '规格', dataIndex: 'specification' },
          { title: '单位', dataIndex: 'unit', width: 60 },
          { title: '单箱数量', dataIndex: 'skuQuantityPerBox', width: 90 },
          { title: '本组总件数', dataIndex: 'lineTotalQty', width: 100 }
        ],
        detailColumns: [
          {
            title: '物料编码',
            dataIndex: 'materialCode',
            width: 128
          },
          {
            title: '物料名称',
            dataIndex: 'materialName',
            width: 180,
            ellipsis: true
          },
          {
            title: '规格',
            dataIndex: 'specification',
            width: 120,
            ellipsis: true
          },
          {
            title: '数量',
            dataIndex: 'quantity',
            width: 88,
            scopedSlots: { customRender: 'quantity' }
          },
          {
            title: '单位',
            dataIndex: 'unit',
            width: 72
          },
          {
            title: '批次号',
            dataIndex: 'batchNo',
            width: 140,
            ellipsis: true
          },
          {
            title: '备注',
            dataIndex: 'remark',
            width: 160,
            ellipsis: true
          }
        ]
      }
    },

    created() {
      if (true) {
        this.columns.push({
          title: '操作',
          width: '150px',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },

    methods: {
      isBoxInboundMode (record) {
        return (record && (record.inboundMode || '按SKU')) === '按箱'
      },
      formatBoxLwh (box) {
        if (box.boxLength != null && box.boxWidth != null && box.boxHeight != null) {
          return `${box.boxLength} × ${box.boxWidth} × ${box.boxHeight}`
        }
        if (box.boxDimensions && String(box.boxDimensions).trim()) {
          return String(box.boxDimensions).trim()
        }
        return '—'
      },
      boxDetailSkuRows (box) {
        const lines = box.skuLines || []
        const cnt = box.boxCount != null ? Number(box.boxCount) : 0
        return lines.map((sl, i) => ({
          _rowKey: (sl.id || sl.materialId || '') + '-' + i,
          materialCode: sl.materialCode,
          materialName: sl.materialName,
          specification: sl.specification,
          unit: sl.unit,
          skuQuantityPerBox: sl.skuQuantityPerBox,
          lineTotalQty: cnt * (Number(sl.skuQuantityPerBox) || 0)
        }))
      },
      /** 已入账（已审核），尚未完成堆垛入库；旧数据曾用 1 */
      isAuditedOnly (status) {
        return status === '已审核' || status === '1'
      },
      /** 是否有上架在途/已部分上架（含仅「待上架」草稿，与列表「已上架」列区分） */
      hasShelvingProgress (record) {
        if (!record) return false
        const isBox = (record.inboundMode || '按SKU') === '按箱'
        if (isBox) {
          return (Number(record.shelvedBoxCount) || 0) > 0 || (Number(record.pendingPutawayBoxCount) || 0) > 0
        }
        return (Number(record.shelvedQuantity) || 0) > 0 || (Number(record.pendingPutawayQuantity) || 0) > 0
      },
      /** 仍可继续创建上架单：已审核或入库中，且未全部上架完成 */
      canCreatePutaway (record) {
        if (!record || this.isShelfFullyComplete(record)) return false
        const s = record.status
        if (s === '已入库') return false
        return this.isAuditedOnly(s) || s === '入库中'
      },
      isStockedIn (status) {
        return status === '已入库'
      },
      /** 已入堆垛队列，等待 PLC 连续任务完成 */
      isWarehouseInbounding (status) {
        return status === '入库中'
      },
      showAudit (status) {
        return !this.isAuditedOnly(status) && !this.isStockedIn(status) && !this.isWarehouseInbounding(status)
      },
      showUnAudit (status) {
        return this.isAuditedOnly(status)
      },
      showExecuteInbound (status) {
        return false
      },
      /** 更多菜单：已审核或已入库时可手动重发堆垛（与后端 RedispatchStackerTasks 一致） */
      showRedispatchStackerMenuItem (record) {
        return false
      },
      /** 仅在有堆垛下发异常且单据可重发时显示（已审核/已入库） */
      showRedispatchStacker (record) {
        if (!record || !this.hasStackerDispatchError(record)) return false
        const s = record.status
        return this.isAuditedOnly(s) || this.isStockedIn(s) || this.isWarehouseInbounding(s)
      },
      statusTagText (status) {
        if (this.isStockedIn(status)) return '已入库'
        if (this.isWarehouseInbounding(status)) return '入库中'
        if (this.isAuditedOnly(status)) return '已审核'
        return '未审核'
      },
      statusTagColor (status) {
        if (this.isStockedIn(status)) return 'blue'
        if (this.isWarehouseInbounding(status)) return 'cyan'
        if (this.isAuditedOnly(status)) return 'green'
        return 'red'
      },
      /**
       * 列表/详情展示：与数据库状态对齐——仅在有已上架累计或库内为「入库中」时显示「入库中」；
       * 刚审核通过、尚未创建/确认上架时仍显示「已审核」。全部上架完成后显示「已入库」。
       */
      inboundListStatusDisplay (record) {
        if (!record) return { text: '—', color: 'default' }
        const raw = record.status
        if (this.isShelfFullyComplete(record)) {
          return { text: '已入库', color: 'blue' }
        }
        if (this.isAuditedOnly(raw)) {
          if (this.hasShelvingProgress(record)) {
            return { text: '入库中', color: 'cyan' }
          }
          return { text: '已审核', color: 'green' }
        }
        if (this.isWarehouseInbounding(raw)) {
          return { text: '入库中', color: 'cyan' }
        }
        if (this.isStockedIn(raw)) {
          return { text: '已入库', color: 'blue' }
        }
        return { text: this.statusTagText(raw), color: this.statusTagColor(raw) }
      },
      /**
       * 是否已全部上架：与「未上架/已上架」列同一口径。
       * 按箱且能汇总出总箱数时比箱数；否则（箱数为 0/未返回）按件数比，避免与列表列不一致而误显示「已入库」。
       */
      isShelfFullyComplete (record) {
        const isBox = (record.inboundMode || '按SKU') === '按箱'
        if (isBox) {
          const totalBox = Number(record.totalPhysicalBoxCount) || 0
          const shelvedBox = Number(record.shelvedBoxCount) || 0
          if (totalBox > 0) {
            return shelvedBox + 1e-9 >= totalBox
          }
        }
        const total = Number(record.totalQuantity) || 0
        const shelved = Number(record.shelvedQuantity) || 0
        if (total <= 0) return true
        return shelved + 1e-9 >= total
      },
      hasStackerDispatchError (record) {
        const t = record && record.stackerDispatchError
        return !!(t && String(t).trim())
      },
      handleAdd() {
        this.$refs.editForm.add()
      },

      handleImport() {
        this.$refs.importForm.show()
      },

      async handleExport() {
          this.confirmLoading = true
          const response = await wcsOtherInboundExport(this.queryParam)
          
          this.downloadFile(response, `其它入库数据_${new Date().toLocaleString('zh-CN').replace(/[^]/g, '')}.xlsx`)
      },

      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.confirmLoading = true
        const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
        const response = await wcsOtherInboundExportSelected(paramIds)
        this.downloadFile(response, `其它入库数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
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
        this.wcsOtherInboundDelete(param)
      },

      batchDelete() {
        const paramIds = this.selectedRowKeys.map((d) => {
          return { 'id': d }
        })
        this.wcsOtherInboundDelete(paramIds)
      },

      wcsOtherInboundDelete(param) {
        wcsOtherInboundDelete(param).then((res) => {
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
      
      // 显示明细（拉详情以带出堆垛/箱规提示）
      async showDetail(record) {
        this.detailVisible = true
        this.detailLoading = true
        this.currentRecord = null
        try {
          const res = await wcsOtherInboundGetById({ id: record.id })
          if (res.success && res.data) {
            const d = res.data
            this.currentRecord = {
              ...d,
              orderCode: d.orderNo || d.orderCode,
              inboundMode: d.inboundMode || '按SKU',
              details: d.details || [],
              boxes: d.boxes || []
            }
          } else {
            this.currentRecord = { ...record, orderCode: record.orderNo || record.orderCode, details: record.details || [] }
          }
        } catch (e) {
          this.currentRecord = { ...record, orderCode: record.orderNo || record.orderCode, details: record.details || [] }
          this.$message.warning('加载详情失败，已显示列表数据')
        } finally {
          this.detailLoading = false
        }
      },

      batchAudit () {
        const toAudit = (this.selectedRows || []).filter((r) => this.showAudit(r.status))
        if (!toAudit.length) {
          this.$message.warning('所选单据中没有可审核的入库单（须为未审核且未在入库中）')
          return
        }
        this.$confirm({
          title: '批量审核',
          content: `将对 ${toAudit.length} 张可审核入库单执行审核。`,
          onOk: () => {
            const param = toAudit.map((r) => ({ id: r.id }))
            return wcsOtherInboundBatchAudit(param).then((res) => {
              if (res.success) {
                const d = res.data || {}
                const fails = d.failures || d.Failures || []
                if (fails.length) {
                  this.$notification.warning({
                    message: res.message || '部分单据未通过审核',
                    description: Array.isArray(fails) ? fails.join('\n') : String(fails),
                    duration: 0
                  })
                } else {
                  this.$message.success(res.message || '批量审核成功')
                }
                this.$refs.table.clearRefreshSelected()
              } else {
                this.$message.error(res.message || '批量审核失败')
              }
            }).catch((err) => {
              this.$message.error('批量审核错误：' + (err.message || '未知错误'))
            })
          }
        })
      },

      openMixedPutaway () {
        const rows = this.selectedRows || []
        if (!rows.length) {
          this.$message.warning('请先选择入库单')
          return
        }
        const notOk = rows.filter((r) => !this.canCreatePutaway(r))
        if (notOk.length) {
          this.$message.warning('存在不可创建上架单的单据：须为已审核或「入库中」，且未全部完成上架（「已入库」不可再建）')
          return
        }
        const modes = new Set(rows.map((r) => (r.inboundMode || '按SKU').trim()))
        if (modes.size > 1) {
          this.$message.error('混装上架要求所选入库单「入库模式」一致（均为按 SKU 或均为按箱）')
          return
        }
        const nos = rows.map((r) => r.orderNo || r.orderCode).filter(Boolean)
        if (nos.length !== rows.length) {
          this.$message.error('部分记录缺少入库单号')
          return
        }
        this.$refs.putawayEditForm.addWithInboundMix(nos)
      },

      // 审核
      audit(record) {
        const auditData = {
          id: record.id
        }
        wcsOtherInboundAudit(auditData).then((res) => {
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
        wcsOtherInboundUnAudit(unAuditData).then((res) => {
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
        wcsOtherInboundRedispatchStackerTasks({ id: record.id }).then((res) => {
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

      openPutawayCreate (record) {
        const no = record.orderNo || record.orderCode
        if (!no) {
          this.$message.warning('缺少入库单号')
          return
        }
        if (!this.canCreatePutaway(record)) {
          if (this.isShelfFullyComplete(record)) {
            this.$message.warning('该入库单已完成上架')
          } else {
            this.$message.warning('仅已审核或入库中的入库单可创建上架单')
          }
          return
        }
        this.$refs.putawayEditForm.addWithInbound(no)
      },
      openPutawayCreateFromDetail () {
        if (!this.currentRecord) return
        this.openPutawayCreate(this.currentRecord)
      },
      onPutawayListDrawerClose () {
        this.putawayListVisible = false
        this.putawayListContextRecord = null
      },
      openPutawayListDrawer (record) {
        const no = record.orderNo || record.orderCode
        if (!no) {
          this.$message.warning('缺少入库单号')
          return
        }
        this.putawayListContextRecord = record
        this.putawayListVisible = true
        this.putawayListLoading = true
        this.putawayListRows = []
        wcsPutawayOrderPage({ pageNo: 1, pageSize: 200, inboundOrderNo: no }).then((res) => {
          if (res.success && res.data && res.data.rows) {
            this.putawayListRows = res.data.rows.map((r) => ({
              ...r,
              orderCode: r.orderNo
            }))
          }
        }).finally(() => {
          this.putawayListLoading = false
        })
      },
      auditPutawayInDrawer (record) {
        if (!record || !record.id) return
        wcsPutawayOrderAuditPutaway({ id: record.id }).then((res) => {
          if (res.success) {
            this.$message.success(res.message || '确认上架成功')
            if (this.putawayListContextRecord) {
              this.openPutawayListDrawer(this.putawayListContextRecord)
            }
            this.$refs.table.refresh()
            if (this.putawayOrderDetail && this.putawayOrderDetail.id === record.id) {
              this.openPutawayOrderDetail(record)
            }
          } else {
            this.$message.error(res.message || '确认上架失败')
          }
        }).catch((err) => {
          this.$message.error((err && err.message) || '确认上架失败')
        })
      },
      async openPutawayOrderDetail (record) {
        if (!record || !record.id) {
          this.$message.warning('无法打开上架单详情')
          return
        }
        this.putawayOrderDetailVisible = true
        this.putawayOrderDetailLoading = true
        this.putawayOrderDetail = null
        try {
          const res = await wcsPutawayOrderGetById({ id: record.id })
          if (res.success && res.data) {
            const x = res.data
            this.putawayOrderDetail = { ...x, orderCode: x.orderNo }
          } else {
            this.$message.error((res && res.message) || '加载上架单失败')
            this.putawayOrderDetailVisible = false
          }
        } catch (e) {
          this.$message.error((e && e.message) || '加载上架单失败')
          this.putawayOrderDetailVisible = false
        } finally {
          this.putawayOrderDetailLoading = false
        }
      },
      putawayStatusText (s) {
        const m = { 待上架: '待上架', 已上架: '已上架', 上架中: '上架中', 上架完成: '上架完成' }
        return m[s] || s || '—'
      },
      putawayStatusColor (s) {
        const m = { 待上架: 'orange', 已上架: 'green', 上架中: 'cyan', 上架完成: 'blue' }
        return m[s] || 'default'
      },

      executeWarehouseInbound (record) {
        wcsOtherInboundExecuteWarehouseInbound({ id: record.id }).then((res) => {
          if (res.success) {
            const msg = res.message || '入库成功'
            if (msg.indexOf('异常') >= 0 || msg.indexOf('失败') >= 0) {
              this.$message.warning(msg)
            } else {
              this.$message.success(msg)
            }
            this.$refs.table.refresh()
          } else {
            this.$message.error(res.message || '入库失败')
          }
        }).catch((err) => {
          this.$message.error((err && err.message) || '入库失败')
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
    margin-left: 8px;
  }

  .inbound-box-tag {
    margin-left: 6px;
    vertical-align: middle;
    line-height: 20px;
    padding: 0 7px;
  }

  .inbound-detail-table-wrap {
    width: 100%;
    max-width: 100%;
  }
</style>
