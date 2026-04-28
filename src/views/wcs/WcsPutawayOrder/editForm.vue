<template>
  <a-modal
    :title="isAdd ? '新增上架单' : '编辑上架单'"
    width="82%"
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-alert
        v-if="!isAdd"
        type="info"
        show-icon
        style="margin-bottom: 12px"
        :message="editModeBannerText"
      />
      <a-form :form="form">
        <a-form-item style="display:none"><a-input v-decorator="['id']" /></a-form-item>
        <a-row :gutter="16" class="putaway-form-head">
          <a-col :xs="24" :lg="7">
            <a-form-item label="上架单号" :labelCol="{ span: 8 }" :wrapperCol="{ span: 16 }">
              <a-input v-decorator="['orderNo']" disabled />
            </a-form-item>
          </a-col>
          <a-col :xs="24" :lg="17">
            <a-form-item label="入库单号" :labelCol="{ span: 4 }" :wrapperCol="{ span: 20 }">
              <a-input-group compact class="putaway-inbound-load-group">
                <a-input
                  v-decorator="['inboundOrderNo', { rules: [{ required: true, message: '请输入入库单号（须已审核或入库中）' }] }]"
                  :disabled="!isAdd"
                  :placeholder="isAdd ? '输入单号后点击右侧「加载」' : '入库单号'"
                  :style="{ width: isAdd ? 'calc(100% - 108px)' : '100%' }"
                  @pressEnter="isAdd ? loadInbound() : null"
                />
                <a-button v-if="isAdd" type="primary" style="width: 108px" @click="loadInbound">加载入库单</a-button>
              </a-input-group>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16" class="putaway-pallet-row">
          <a-col :xs="24" :lg="10">
            <a-form-item label="容器号" :labelCol="{ span: 7 }" :wrapperCol="{ span: 17 }">
              <a-input
                v-decorator="['palletCode', { rules: [{ required: true, message: '请输入容器号' }] }]"
                placeholder="请输入容器号"
              />
            </a-form-item>
          </a-col>
          <a-col v-if="showMixInboundRow" :xs="24" :lg="14" class="putaway-mix-inline-col">
            <div class="putaway-mix-inline">
              <span class="putaway-mix-inline__label">混托追加</span>
              <a-input
                v-model="mixExtraInboundNo"
                :placeholder="inboundModeIsBox ? '追加入库单号（按箱）' : '追加入库单号（按SKU）'"
                class="putaway-mix-inline__input"
                @pressEnter="loadSecondInboundForMix"
              />
              <a-button type="dashed" icon="plus" @click="loadSecondInboundForMix">追加</a-button>
            </div>
            <div v-if="lineRows.length && hasMixMultipleInbounds" class="putaway-mix-inline__ok">
              <a-icon type="check-circle" theme="filled" /> 已合并多张入库单
            </div>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="自动分配库位" :labelCol="{ span: 10 }" :wrapperCol="{ span: 14 }">
              <a-checkbox
                v-decorator="['useAutoLocation', { valuePropName: 'checked', initialValue: true }]"
                @change="(e) => { autoAllocateLocation = e.target.checked }"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16" v-show="!autoAllocateLocation">
          <a-col :span="16">
            <a-form-item label="上架库位" :labelCol="{ span: 4 }" :wrapperCol="{ span: 18 }">
              <a-input-group compact>
                <a-input
                  read-only
                  :value="locationPickerLabel"
                  placeholder="手动选择库位（不勾选自动分配时必填）"
                  style="width: calc(100% - 96px); cursor: pointer;"
                  @click="openLocationSelectModal"
                />
                <a-button type="primary" icon="environment" style="width: 96px;" @click="openLocationSelectModal">选择</a-button>
              </a-input-group>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="备注" :labelCol="{ span: 3 }" :wrapperCol="{ span: 20 }">
          <a-textarea v-decorator="['remark']" :rows="2" placeholder="选填" />
        </a-form-item>
        <a-form-item label="上架明细" :labelCol="{ span: 3 }" :wrapperCol="{ span: 20 }" class="putaway-detail-form-item">
          <!-- 整单统一上架方式：线型页签（与库存明细/库存流水一致），表格在页签下方 -->
          <div v-if="inboundModeIsBox && lineRows.length" class="putaway-shelf-mode-tabs">
            <a-tabs
              :activeKey="putawayUiMode"
              type="line"
              :animated="false"
              :tabBarStyle="{ marginBottom: '12px' }"
              @change="onPutawayUiModeTabChange"
            >
              <a-tab-pane
                key="box"
                tab="按箱上架"
                :disabled="shelfModeLocked && lockedMode === '按SKU'"
              >
                <span class="putaway-shelf-mode-tabs__pane-placeholder" />
              </a-tab-pane>
              <a-tab-pane
                key="sku"
                tab="按SKU上架"
                :disabled="shelfModeLocked && lockedMode === '按箱'"
              >
                <span class="putaway-shelf-mode-tabs__pane-placeholder" />
              </a-tab-pane>
            </a-tabs>
            <div v-if="shelfModeLocked && lockedMode" class="putaway-shelf-mode-tabs__hint">
              本入库单首张上架单已选「{{ lockedMode }}」，后续上架单须保持一致，不可切换。
            </div>
          </div>
          <a-table
            :columns="displayLineColumns"
            :data-source="lineRows"
            row-key="key"
            :pagination="false"
            size="small"
            class="putaway-lines-table"
            :scroll="putawayTableScroll"
          >
            <template slot="shelvingInput" slot-scope="text, record">
              <template v-if="putawayUiMode === 'box'">
                <div class="putaway-shelving-cell">
                  <div class="putaway-shelving-cell__input-row">
                    <span class="putaway-shelving-cell__label">上架箱数</span>
                    <a-input-number
                      :min="0"
                      :max="maxShelvingBoxes(record)"
                      :precision="0"
                      :step="1"
                      size="small"
                      class="putaway-shelving-cell__num"
                      v-model="record.shelvingBoxQty"
                      @change="() => onShelvingBoxQtyChange(record)"
                    />
                    <span class="putaway-shelving-cell__unit">箱</span>
                  </div>
                  <div class="putaway-shelving-cell__equiv">
                    折合 <strong>{{ formatShelvingPieces(record) }}</strong> 件（按入库箱规）
                  </div>
                </div>
              </template>
              <template v-else>
                <a-input-number
                  :min="0"
                  :max="record.remain"
                  :step="0.01"
                  size="small"
                  style="width: 100%; max-width: 160px"
                  v-model="record.shelvingQuantity"
                />
              </template>
            </template>
            <template slot="boxMaterials" slot-scope="text, record">
              <div
                v-if="record.rowKind === 'box' && record.skuLineParts && record.skuLineParts.length"
                class="putaway-box-materials"
              >
                <a-tooltip
                  v-for="(p, i) in record.skuLineParts"
                  :key="i"
                  :title="boxMaterialLineTooltip(p)"
                >
                  <div class="putaway-box-materials__chip">
                    <span class="putaway-box-materials__code">{{ p.materialCode || '—' }}</span>
                    <span v-if="p.materialName" class="putaway-box-materials__name">{{ p.materialName }}</span>
                    <span class="putaway-box-materials__spb">×{{ p.spb }}/箱</span>
                  </div>
                </a-tooltip>
              </div>
              <span v-else>—</span>
            </template>
            <template slot="sqty" slot-scope="text, record, index">
              <a-input-number :min="0" :step="0.01" style="width: 100%" v-model="record.shelvingQuantity" @change="() => onQty(index)" />
            </template>
          </a-table>
          <div v-if="!lineRows.length" class="putaway-empty-hint">请先加载入库单（须为已审核或入库中）</div>
          <a-alert
            v-if="inboundModeIsBox && lineRows.length"
            type="info"
            show-icon
            class="putaway-mode-hint-alert"
            message="上架方式说明"
            description="页签在整单维度切换「按箱」或「按 SKU」：按箱时一行对应一组物理箱；按 SKU 时按箱内物料行填写。同一入库单后续上架单须与首张方式一致；保存时按件数校验余量。"
          />
        </a-form-item>
      </a-form>
    </a-spin>
    <location-select-modal
      :visible="locationSelectModalVisible"
      :location-list="locationList"
      :allow-clear="true"
      :selected-code="boundLocationCode"
      @pick="handleLocationPick"
      @clear="handleLocationClearPick"
      @cancel="locationSelectModalVisible = false"
    />
  </a-modal>
</template>

<script>
import { wcsPutawayOrderAdd, wcsPutawayOrderEdit, wcsPutawayOrderGenerateOrderNo, wcsPutawayOrderGetById, wcsPutawayOrderGetInboundPutawayRemain, wcsPutawayOrderGetInboundPutawayShelfModeLock } from '@/api/modular/wcs/WcsPutawayOrder'
import { wcsOtherInboundGetByOrderNo, wcsOtherInboundGetById } from '@/api/modular/wcs/WcsOtherInbound'
import { wcsLocationList } from '@/api/modular/wcs/WcsLocation'
import locationSelectModal from '@/views/wcs/WcsLocation/locationSelectModal'

export default {
  components: { locationSelectModal },
  data () {
    return {
      form: this.$form.createForm(this),
      visible: false,
      confirmLoading: false,
      isAdd: true,
      inboundOrderId: null,
      autoAllocateLocation: true,
      locationList: [],
      locationSelectModalVisible: false,
      locationPickerLabel: '',
      boundLocationCode: '',
      selectedLocationId: null,
      lineRows: [],
      inboundModeIsBox: false,
      /** 按箱入库单页签：box | sku，整单统一 */
      putawayUiMode: 'box',
      shelfModeLocked: false,
      /** 后端锁定：按箱 | 按SKU | null */
      lockedMode: null,
      /** 按箱入库：最近一次加载的箱列表（用于切换页签时重建行） */
      boxInboundRawBoxes: [],
      /** 已上架占用（箱内 SKU 行），键 b:{guid} / d:{guid} */
      inboundShelvedAlreadyMap: {},
      mixExtraInboundNo: '',
      rowKeySeq: 0,
      /** 编辑时从 GetById 带出，用于混托追加与顶部说明 */
      editingPutawayStatus: null
    }
  },
  computed: {
    showMixInboundRow () {
      return this.isAdd || this.editingPutawayStatus === '待上架'
    },
    editModeBannerText () {
      const s = this.editingPutawayStatus || '—'
      return `当前状态：${s} · 仅「待上架」可保存；混托可追加入库明细后一并保存`
    },
    hasMixMultipleInbounds () {
      const set = new Set(
        (this.lineRows || []).map((r) => r && (r.inboundOrderId || r.InboundOrderId)).filter(Boolean)
      )
      return set.size > 1
    },
    /** 按箱宽表启用横向滚动，避免挤压「箱内物料」列 */
    putawayTableScroll () {
      if (this.inboundModeIsBox && this.putawayUiMode === 'box') {
        return { x: 1280 }
      }
      return undefined
    },
    displayLineColumns () {
      if (this.inboundModeIsBox) {
        if (this.putawayUiMode === 'box') {
          const boxCols = [
            { title: '序号', dataIndex: 'displayIndex', width: 52 },
            { title: '系统箱唛', dataIndex: 'systemCartonLabel', width: 120, ellipsis: true },
            { title: '外部箱唛', dataIndex: 'externalCartonLabel', width: 120, ellipsis: true },
            { title: '箱规格', dataIndex: 'boxDimensionsDisplay', width: 100, ellipsis: true },
            { title: '入库箱数', dataIndex: 'inboundBoxCount', width: 80 },
            { title: '入库件数', dataIndex: 'inboundPieces', width: 88 },
            { title: '箱内物料', key: 'boxMaterials', scopedSlots: { customRender: 'boxMaterials' }, width: 300 },
            {
              title: '可上架余量(箱)',
              key: 'remainBoxes',
              width: 120,
              align: 'right',
              customRender: (text, record) => {
                if (record.rowKind !== 'box') return '—'
                return this.maxShelvingBoxes(record)
              }
            },
            { title: '上架箱数', key: 'shelvingInput', scopedSlots: { customRender: 'shelvingInput' }, width: 200, align: 'left' }
          ]
          if (this.hasMixMultipleInbounds) {
            boxCols.splice(2, 0, { title: '入库单', dataIndex: 'inboundOrderNo', width: 100, ellipsis: true })
          }
          return boxCols
        }
        const qtyTitle = '上架数量(件)'
        const skuLineCols = [
          { title: '物料编码', dataIndex: 'materialCode', width: 100 },
          { title: '物料名称', dataIndex: 'materialName', ellipsis: true },
          { title: '每箱件数', dataIndex: 'skuQuantityPerBox', width: 80 },
          { title: '入库箱数', dataIndex: 'inboundBoxCount', width: 80 },
          { title: '入库件数', dataIndex: 'inboundQty', width: 88 },
          { title: '可上架余量(件)', dataIndex: 'remain', width: 112 },
          { title: qtyTitle, key: 'shelvingInput', scopedSlots: { customRender: 'shelvingInput' }, width: 300 }
        ]
        if (this.hasMixMultipleInbounds) {
          skuLineCols.splice(2, 0, { title: '入库单', dataIndex: 'inboundOrderNo', width: 100, ellipsis: true })
        }
        return skuLineCols
      }
      const base = [
        { title: '物料编码', dataIndex: 'materialCode' },
        { title: '物料名称', dataIndex: 'materialName' },
        { title: '行类型', dataIndex: 'lineType' }
      ]
      if (this.hasMixMultipleInbounds) {
        base.splice(2, 0, { title: '入库单号', dataIndex: 'inboundOrderNo', width: 120, ellipsis: true })
      }
      return base.concat([
        { title: '入库数量', dataIndex: 'inboundQty' },
        { title: '可上架余量', dataIndex: 'remain' },
        { title: '上架数量', dataIndex: 'shelvingQuantity', scopedSlots: { customRender: 'sqty' } }
      ])
    }
  },
  mounted () {
    this.getLocationList()
  },
  methods: {
    add () {
      this.isAdd = true
      this.visible = true
      this.inboundOrderId = null
      this.inboundModeIsBox = false
      this.putawayUiMode = 'box'
      this.shelfModeLocked = false
      this.lockedMode = null
      this.boxInboundRawBoxes = []
      this.inboundShelvedAlreadyMap = {}
      this.mixExtraInboundNo = ''
      this.rowKeySeq = 0
      this.lineRows = []
      this.selectedLocationId = null
      this.editingPutawayStatus = null
      this.form.resetFields()
      this.autoAllocateLocation = true
      wcsPutawayOrderGenerateOrderNo().then((res) => {
        if (res.success) this.form.setFieldsValue({ orderNo: res.data, useAutoLocation: true })
      })
    },
    /** 从入库单列表带入单号并自动加载明细（已审核或入库中） */
    addWithInbound (orderNo) {
      const no = orderNo && String(orderNo).trim()
      if (!no) {
        this.add()
        return
      }
      this.isAdd = true
      this.visible = true
      this.inboundOrderId = null
      this.inboundModeIsBox = false
      this.putawayUiMode = 'box'
      this.shelfModeLocked = false
      this.lockedMode = null
      this.boxInboundRawBoxes = []
      this.inboundShelvedAlreadyMap = {}
      this.mixExtraInboundNo = ''
      this.lineRows = []
      this.selectedLocationId = null
      this.boundLocationCode = ''
      this.locationPickerLabel = ''
      this.editingPutawayStatus = null
      this.form.resetFields()
      this.autoAllocateLocation = true
      wcsPutawayOrderGenerateOrderNo().then((res) => {
        if (!res.success) return
        this.form.setFieldsValue({ orderNo: res.data, useAutoLocation: true, inboundOrderNo: no })
        this.$nextTick(() => this.loadInbound())
      })
    },
    /**
     * 自其它入库多选：首张入库单生成上架单并自动追加入库明细（同「追加入库明细」规则，可混托一单）。
     * @param {string[]} orderNos 入库单号列表（有序、会去重；仅一张时同 addWithInbound）
     */
    async addWithInboundMix (orderNos) {
      const arr = (Array.isArray(orderNos) ? orderNos : [])
        .map((n) => (n != null ? String(n).trim() : ''))
        .filter(Boolean)
      const seen = new Set()
      const list = []
      for (const n of arr) {
        if (seen.has(n)) continue
        seen.add(n)
        list.push(n)
      }
      if (!list.length) {
        this.add()
        return
      }
      if (list.length === 1) {
        this.addWithInbound(list[0])
        return
      }
      this.isAdd = true
      this.visible = true
      this.inboundOrderId = null
      this.inboundModeIsBox = false
      this.putawayUiMode = 'box'
      this.shelfModeLocked = false
      this.lockedMode = null
      this.boxInboundRawBoxes = []
      this.inboundShelvedAlreadyMap = {}
      this.mixExtraInboundNo = ''
      this.lineRows = []
      this.rowKeySeq = 0
      this.selectedLocationId = null
      this.boundLocationCode = ''
      this.locationPickerLabel = ''
      this.editingPutawayStatus = null
      this.form.resetFields()
      this.autoAllocateLocation = true
      const gen = await wcsPutawayOrderGenerateOrderNo()
      if (!gen.success) {
        this.$message.error(gen.message || '生成上架单号失败')
        return
      }
      this.form.setFieldsValue({ orderNo: gen.data, useAutoLocation: true, inboundOrderNo: list[0] })
      await this.$nextTick()
      await this.loadInbound()
      if (!this.inboundOrderId) {
        return
      }
      for (let i = 1; i < list.length; i++) {
        this.mixExtraInboundNo = list[i]
        await this.loadSecondInboundForMix()
      }
    },
    async edit (record) {
      this.isAdd = false
      this.visible = true
      this.confirmLoading = true
      try {
        const res = await wcsPutawayOrderGetById({ id: record.id })
        if (!res.success) {
          this.$message.error(res.message)
          this.visible = false
          return
        }
        const p = res.data
        const st = (p.status != null && String(p.status).trim()) || ''
        if (st && st !== '待上架') {
          this.$message.warning('仅「待上架」上架单可编辑，请从列表刷新后再试')
          this.visible = false
          return
        }
        this.editingPutawayStatus = st || '待上架'
        this.inboundOrderId = p.inboundOrderId
        this.inboundModeIsBox = ((p.inboundMode || '') + '').trim() === '按箱'
        const pal =
          (p.pallets && p.pallets.length && (p.pallets[0].palletCode || p.pallets[0].PalletCode)) ||
          p.palletCode ||
          ''
        this.form.setFieldsValue({
          id: p.id,
          orderNo: p.orderNo,
          inboundOrderNo: p.inboundOrderNo,
          palletCode: pal,
          useAutoLocation: p.useAutoLocation,
          remark: p.remark
        })
        this.autoAllocateLocation = !!p.useAutoLocation
        if (p.locationCode) {
          this.selectedLocationId = p.locationId
          this.boundLocationCode = p.locationCode
          this.refreshLocationPickerDisplay()
        } else {
          this.selectedLocationId = null
          this.boundLocationCode = ''
          this.locationPickerLabel = ''
        }
        this.boxInboundRawBoxes = []
        this.inboundShelvedAlreadyMap = {}
        if (this.inboundModeIsBox) {
          const sourceIds = p.sourceInboundOrderIds || p.SourceInboundOrderIds || null
          const hasMulti = Array.isArray(sourceIds) && sourceIds.length > 1
          if (hasMulti) {
            const merged = []
            for (const iid of sourceIds) {
              const invRes = await wcsOtherInboundGetById({ id: iid })
              if (!invRes.success || !invRes.data) {
                this.$message.error((invRes && invRes.message) || '加载入库单失败')
                this.visible = false
                return
              }
              const inv = invRes.data
              const raw = inv.boxes || inv.Boxes || []
              raw.forEach((b) => {
                merged.push({
                  ...b,
                  mixInboundOrderId: inv.id,
                  mixInboundOrderNo: inv.orderNo || ''
                })
              })
            }
            this.boxInboundRawBoxes = merged
          } else {
            const invRes = await wcsOtherInboundGetByOrderNo({ orderNo: String(p.inboundOrderNo || '').trim() })
            if (!invRes.success) {
              this.$message.error(invRes.message || '加载入库单失败')
              this.visible = false
              return
            }
            const inv0 = invRes.data
            this.boxInboundRawBoxes = (inv0.boxes || []).map((b) => ({
              ...b,
              mixInboundOrderId: inv0.id,
              mixInboundOrderNo: inv0.orderNo || ''
            }))
          }
          const allInboundIds = hasMulti
            ? sourceIds
            : [p.inboundOrderId]
          this.inboundShelvedAlreadyMap = {}
          for (const oid of allInboundIds) {
            const part = await this.fetchInboundShelvedAlreadyMap(oid, p.id)
            this.inboundShelvedAlreadyMap = { ...this.inboundShelvedAlreadyMap, ...part }
          }
          try {
            const lockRes = await wcsPutawayOrderGetInboundPutawayShelfModeLock({
              inboundOrderId: p.inboundOrderId,
              excludePutawayOrderId: p.id
            })
            this.applyShelfLockFromApi(lockRes)
          } catch (e) {
            console.warn(e)
          }
          if (!this.shelfModeLocked && (p.details || []).length) {
            const t = p.details[0].putawayLineType
            this.putawayUiMode = (t === '按箱') ? 'box' : 'sku'
          }
          this.rebuildLineRowsFromBoxes()
          this.syncRowsForPutawayUiMode()
          this.mergePutawayDetailsFromServer(p.details || [])
        } else {
          this.rowKeySeq = 0
          this.lineRows = (p.details || []).map((d) => {
            const qty = Number(d.inboundLineQuantity) || 0
            const already = Number(d.alreadyShelvedQuantity) || 0
            const sq = Number(d.shelvingQuantity) || 0
            const rem = qty - already + sq
            return {
              key: `r-${++this.rowKeySeq}`,
              rowKind: 'detail',
              inboundDetailId: d.inboundDetailId,
              inboundOrderId: d.inboundSourceOrderId || d.InboundSourceOrderId || p.inboundOrderId,
              inboundOrderNo: d.inboundOrderNo || p.inboundOrderNo,
              materialCode: d.materialCode,
              materialName: d.materialName,
              lineType: d.putawayLineType || '按SKU',
              inboundQty: qty,
              remain: rem,
              shelvingQuantity: sq
            }
          })
        }
      } finally {
        this.confirmLoading = false
      }
    },
    getLocationList () {
      return wcsLocationList().then((res) => {
        if (res.success) this.locationList = res.data || []
      })
    },
    refreshLocationPickerDisplay () {
      const code = this.boundLocationCode
      if (!code) {
        this.locationPickerLabel = ''
        return
      }
      const loc = this.locationList.find((i) => i.locationCode === code)
      this.locationPickerLabel = loc ? `${loc.locationCode} - ${loc.locationName}` : code
    },
    openLocationSelectModal () {
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = true
    },
    handleLocationPick (rec) {
      this.boundLocationCode = rec.locationCode
      this.selectedLocationId = rec.id
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },
    handleLocationClearPick () {
      this.boundLocationCode = ''
      this.selectedLocationId = null
      this.locationPickerLabel = ''
      this.locationSelectModalVisible = false
    },
    async loadInbound () {
      const orderNo = this.form.getFieldValue('inboundOrderNo')
      if (!orderNo || !String(orderNo).trim()) {
        this.$message.warning('请输入入库单号')
        return
      }
      this.confirmLoading = true
      try {
        const res = await wcsOtherInboundGetByOrderNo({ orderNo: String(orderNo).trim() })
        if (!res.success) {
          this.$message.error(res.message || '加载失败')
          return
        }
        const inv = res.data
        const st = inv.status != null ? String(inv.status).trim() : ''
        if (st === '已入库') {
          this.$message.error('已完成上架的入库单不可再创建上架单')
          return
        }
        if (st !== '已审核' && st !== '1' && st !== '入库中') {
          this.$message.error('仅已审核或入库中的入库单可创建上架单')
          return
        }
        this.inboundOrderId = inv.id

        const excludeId = !this.isAdd && this.form.getFieldValue('id') ? this.form.getFieldValue('id') : null
        this.inboundShelvedAlreadyMap = await this.fetchInboundShelvedAlreadyMap(inv.id, excludeId)

        const mode = (inv.inboundMode || '按SKU').trim()
        this.inboundModeIsBox = mode === '按箱'
        if (mode === '按箱') {
          const raw = inv.boxes || []
          this.boxInboundRawBoxes = raw.map((b) => ({
            ...b,
            mixInboundOrderId: inv.id,
            mixInboundOrderNo: inv.orderNo || ''
          }))
          if (!this.boxInboundRawBoxes.length) {
            this.$message.warning('按箱入库单暂无箱内 SKU 明细')
            return
          }
          const lockParams = { inboundOrderId: inv.id }
          if (excludeId) lockParams.excludePutawayOrderId = excludeId
          try {
            const lockRes = await wcsPutawayOrderGetInboundPutawayShelfModeLock(lockParams)
            this.applyShelfLockFromApi(lockRes)
          } catch (e) {
            console.warn(e)
          }
          if (!this.shelfModeLocked) {
            this.putawayUiMode = this.inferDefaultPutawayUiModeFromBoxes()
          }
          this.rebuildLineRowsFromBoxes()
          this.syncRowsForPutawayUiMode()
        } else {
          this.boxInboundRawBoxes = []
          this.shelfModeLocked = false
          this.lockedMode = null
          const alreadyMap = this.inboundShelvedAlreadyMap
          this.rowKeySeq = 0
          this.lineRows = (inv.details || []).map((d) => {
            const qty = Number(d.quantity) || 0
            const already = alreadyMap[`d:${d.id}`] || 0
            const remain = Math.max(0, qty - already)
            return {
              key: `r-${++this.rowKeySeq}`,
              rowKind: 'detail',
              inboundDetailId: d.id,
              inboundOrderId: inv.id,
              inboundOrderNo: inv.orderNo || '',
              materialCode: d.materialCode,
              materialName: d.materialName,
              lineType: d.lineType || '按SKU',
              inboundQty: qty,
              remain,
              shelvingQuantity: remain
            }
          })
        }
        const anyRemain = this.lineRows.some((r) => {
          if (r.rowKind === 'box') return this.maxShelvingBoxes(r) > 0
          return (r.remain || 0) > 0
        })
        if (!anyRemain) {
          this.$message.warning('该入库单在已生效上架单中的数量已达计划量，可上架余量为 0')
        }
        this.$message.success('已加载入库明细')
      } finally {
        this.confirmLoading = false
      }
    },
    _mixLockModeMatchesCurrentUi (lockRes) {
      if (!lockRes || !lockRes.success || !lockRes.data) return true
      const d = lockRes.data
      if (!d.lockedMode) return true
      const needBox = d.lockedMode === '按箱'
      if (needBox && this.putawayUiMode !== 'box') {
        this.$message.error('该入库单已有上架单，须与已选方式一致，请先切换到「按箱上架」页签')
        return false
      }
      if (!needBox && d.lockedMode === '按SKU' && this.putawayUiMode !== 'sku') {
        this.$message.error('该入库单已有上架单，须与已选方式一致，请先切换到「按SKU上架」页签')
        return false
      }
      return true
    },
    async loadSecondInboundForMix () {
      const orderNo = (this.mixExtraInboundNo || '').trim()
      if (!orderNo) {
        this.$message.warning('请输入要追加入库单号')
        return
      }
      if (!this.inboundOrderId) {
        this.$message.warning('请先加载首张入库单')
        return
      }
      this.confirmLoading = true
      try {
        const res = await wcsOtherInboundGetByOrderNo({ orderNo: String(orderNo) })
        if (!res.success) {
          this.$message.error(res.message || '加载失败')
          return
        }
        const inv = res.data
        const st = inv.status != null ? String(inv.status).trim() : ''
        if (st === '已入库') {
          this.$message.error('该入库单已入库，不可再参与组托')
          return
        }
        if (st !== '已审核' && st !== '1' && st !== '入库中') {
          this.$message.error('仅已审核或入库中的入库单可追加入组')
          return
        }
        const mode = (inv.inboundMode || '按SKU').trim()
        if (this.inboundModeIsBox) {
          if (mode !== '按箱') {
            this.$message.error('追加入库须与首张一致为「按箱」')
            return
          }
        } else {
          if (mode === '按箱') {
            this.$message.error('追加入库须与首张一致为「按SKU」')
            return
          }
        }
        if (inv.id === this.inboundOrderId) {
          this.$message.warning('与首张入库单相同，无需追加')
          return
        }
        const excludeId = !this.isAdd && this.form.getFieldValue('id') ? this.form.getFieldValue('id') : null
        const lockParams = { inboundOrderId: inv.id }
        if (excludeId) lockParams.excludePutawayOrderId = excludeId
        let lockRes = null
        try {
          lockRes = await wcsPutawayOrderGetInboundPutawayShelfModeLock(lockParams)
        } catch (e) {
          console.warn(e)
        }
        if (lockRes && !this._mixLockModeMatchesCurrentUi(lockRes)) {
          return
        }
        const rem = await this.fetchInboundShelvedAlreadyMap(inv.id, excludeId)
        this.inboundShelvedAlreadyMap = { ...this.inboundShelvedAlreadyMap, ...rem }

        if (this.inboundModeIsBox) {
          const extra = (inv.boxes || []).map((b) => ({
            ...b,
            mixInboundOrderId: inv.id,
            mixInboundOrderNo: inv.orderNo || orderNo
          }))
          if (!extra.length) {
            this.$message.warning('该按箱入库单暂无箱内 SKU 明细')
            return
          }
          this.boxInboundRawBoxes = [...(this.boxInboundRawBoxes || []), ...extra]
          this.rebuildLineRowsFromBoxes()
          this.syncRowsForPutawayUiMode()
        } else {
          const newRows = (inv.details || []).map((d) => {
            const qty = Number(d.quantity) || 0
            const already = this.inboundShelvedAlreadyMap[`d:${d.id}`] || 0
            const remain = Math.max(0, qty - already)
            return {
              key: `r-${++this.rowKeySeq}`,
              rowKind: 'detail',
              inboundDetailId: d.id,
              inboundOrderId: inv.id,
              inboundOrderNo: inv.orderNo || orderNo,
              materialCode: d.materialCode,
              materialName: d.materialName,
              lineType: d.lineType || '按SKU',
              inboundQty: qty,
              remain,
              shelvingQuantity: remain
            }
          })
          this.lineRows = (this.lineRows || []).concat(newRows)
        }
        this.mixExtraInboundNo = ''
        this.$message.success('已追加入库明细，请确认各数量后保存')
      } finally {
        this.confirmLoading = false
      }
    },
    onQty () {},
    /** 混托时首张入库单排第一，与后端主键 InboundOrderId 及 PDA 一致 */
    mergeOrderedSourceInboundIds (primaryId, ...lists) {
      const out = []
      const seen = new Set()
      const push = (id) => {
        if (id == null || id === '') return
        const g = id
        if (seen.has(g)) return
        seen.add(g)
        out.push(g)
      }
      if (primaryId) push(primaryId)
      lists.forEach((li) => (li || []).forEach((id) => push(id)))
      return out
    },
    boxMaterialLineTooltip (p) {
      const code = p.materialCode || ''
      const name = p.materialName || ''
      const spb = p.spb
      return [code, name].filter(Boolean).join(' ') + `（每箱${spb}件）`
    },
    async fetchInboundShelvedAlreadyMap (inboundOrderId, excludePutawayOrderId) {
      const o = Object.create(null)
      const remainParams = { inboundOrderId }
      if (excludePutawayOrderId) remainParams.excludePutawayOrderId = excludePutawayOrderId
      try {
        const rem = await wcsPutawayOrderGetInboundPutawayRemain(remainParams)
        if (rem.success && Array.isArray(rem.data)) {
          rem.data.forEach((x) => {
            const n = Number(x.alreadyShelvedQuantity) || 0
            if (x.inboundDetailId) o[`d:${x.inboundDetailId}`] = n
            if (x.inboundBoxSkuLineId) o[`b:${x.inboundBoxSkuLineId}`] = n
          })
        }
      } catch (e) {
        console.warn(e)
      }
      return o
    },
    formatBoxDimensionsDisplay (box) {
      if (box.boxDimensions) return String(box.boxDimensions)
      const L = box.boxLength
      const W = box.boxWidth
      const H = box.boxHeight
      if (L != null && W != null && H != null) return `${L}×${W}×${H}`
      return '—'
    },
    buildAggregatedBoxRows (boxes, alreadyObj) {
      const rows = []
      ;(boxes || []).forEach((box, bi) => {
        const oid = box.mixInboundOrderId
        const ono = box.mixInboundOrderNo || ''
        const skuLines = box.skuLines || box.SkuLines || []
        const cnt = Number(box.boxCount) || 0
        const skuLineParts = []
        let perBoxPieces = 0
        skuLines.forEach((sl) => {
          const spb = Number(sl.skuQuantityPerBox) || 0
          perBoxPieces += spb
          const maxQty = spb * cnt
          const already = alreadyObj[`b:${sl.id}`] || 0
          const remain = Math.max(0, maxQty - already)
          skuLineParts.push({
            inboundBoxSkuLineId: sl.id,
            spb,
            remain,
            materialCode: sl.materialCode,
            materialName: sl.materialName
          })
        })
        const inboundPieces = perBoxPieces * cnt
        const remainPieces = skuLineParts.reduce((s, p) => s + p.remain, 0)
        rows.push({
          key: `box-${oid || ''}-${box.id || bi}`,
          rowKind: 'box',
          inboundBoxId: box.id,
          inboundOrderId: oid,
          inboundOrderNo: ono,
          displayIndex: (box.sortIndex != null ? box.sortIndex : bi) + 1,
          systemCartonLabel: box.systemCartonLabel || '—',
          externalCartonLabel: box.externalCartonLabel || '—',
          boxDimensionsDisplay: this.formatBoxDimensionsDisplay(box),
          inboundBoxCount: cnt,
          inboundPieces,
          remainPieces,
          skuLineParts,
          lineType: '按箱',
          shelvingBoxQty: 0,
          shelvingQuantity: 0
        })
      })
      return rows
    },
    buildFlattenedSkuLineRows (boxes, alreadyObj) {
      const rows = []
      let idx = 0
      ;(boxes || []).forEach((box) => {
        const oid = box.mixInboundOrderId
        const ono = box.mixInboundOrderNo || ''
        const skuLines = box.skuLines || box.SkuLines || []
        const cnt = Number(box.boxCount) || 0
        skuLines.forEach((sl) => {
          const spb = Number(sl.skuQuantityPerBox) || 0
          const maxQty = spb * cnt
          const already = alreadyObj[`b:${sl.id}`] || 0
          const remain = Math.max(0, maxQty - already)
          rows.push({
            key: `skuline-${sl.id || idx}`,
            rowKind: 'skuLine',
            inboundBoxSkuLineId: sl.id,
            inboundOrderId: oid,
            inboundOrderNo: ono,
            materialCode: sl.materialCode,
            materialName: sl.materialName,
            lineType: '按箱',
            skuQuantityPerBox: spb,
            inboundBoxCount: cnt,
            inboundQty: maxQty,
            remain,
            shelvingBoxQty: 0,
            shelvingQuantity: remain
          })
          idx++
        })
      })
      return rows
    },
    rebuildLineRowsFromBoxes () {
      if (!this.inboundModeIsBox || !this.boxInboundRawBoxes.length) {
        this.lineRows = []
        return
      }
      const already = this.inboundShelvedAlreadyMap || {}
      if (this.putawayUiMode === 'box') {
        this.lineRows = this.buildAggregatedBoxRows(this.boxInboundRawBoxes, already)
      } else {
        this.lineRows = this.buildFlattenedSkuLineRows(this.boxInboundRawBoxes, already)
      }
    },
    inferDefaultPutawayUiModeFromBoxes () {
      const boxRows = this.buildAggregatedBoxRows(this.boxInboundRawBoxes, this.inboundShelvedAlreadyMap || {})
      if (!boxRows.length) return 'box'
      return boxRows.every((r) => this.maxShelvingBoxes(r) === 0) ? 'sku' : 'box'
    },
    mergePutawayDetailsFromServer (details) {
      if (!details || !details.length) return
      const bySku = Object.create(null)
      details.forEach((d) => {
        if (d.inboundBoxSkuLineId) bySku[d.inboundBoxSkuLineId] = d
      })
      if (this.inboundModeIsBox && this.putawayUiMode === 'box') {
        this.lineRows.forEach((row) => {
          if (row.rowKind !== 'box') return
          const bs = []
          for (const part of row.skuLineParts) {
            const d = bySku[part.inboundBoxSkuLineId]
            const sq = d ? Number(d.shelvingQuantity) : 0
            const b = part.spb > 0 ? Math.floor(sq / part.spb) : 0
            bs.push(b)
          }
          const b = bs.length ? Math.min.apply(null, bs) : 0
          row.shelvingBoxQty = b
          this.applyBoxRowShelvingQuantities(row)
        })
        return
      }
      if (this.inboundModeIsBox && this.putawayUiMode === 'sku') {
        this.lineRows.forEach((row) => {
          if (row.rowKind !== 'skuLine') return
          const d = bySku[row.inboundBoxSkuLineId]
          if (!d) return
          const sq = Number(d.shelvingQuantity) || 0
          row.shelvingQuantity = sq
          const spb = Number(row.skuQuantityPerBox) || 0
          row.shelvingBoxQty = spb > 0 ? Math.floor(sq / spb) : 0
        })
      }
    },
    applyBoxRowShelvingQuantities (row) {
      let b = Math.max(0, Math.floor(Number(row.shelvingBoxQty) || 0))
      const maxB = this.maxShelvingBoxes(row)
      if (b > maxB) b = maxB
      row.shelvingBoxQty = b
      let total = 0
      for (const part of row.skuLineParts) {
        total += Math.min(part.remain, b * part.spb)
      }
      row.shelvingQuantity = total
    },
    applyShelfLockFromApi (res) {
      this.shelfModeLocked = false
      this.lockedMode = null
      if (!res || !res.success || !res.data) return
      const d = res.data
      if (!d.appliesToBoxInbound) return
      if (d.lockedMode === '按箱') {
        this.shelfModeLocked = true
        this.lockedMode = '按箱'
        this.putawayUiMode = 'box'
      } else if (d.lockedMode === '按SKU') {
        this.shelfModeLocked = true
        this.lockedMode = '按SKU'
        this.putawayUiMode = 'sku'
      }
    },
    syncRowsForPutawayUiMode () {
      if (!this.inboundModeIsBox || !this.lineRows.length) return
      this.lineRows.forEach((r) => {
        if (r.rowKind === 'box') {
          if (this.putawayUiMode !== 'box') return
          const maxB = this.maxShelvingBoxes(r)
          r.shelvingBoxQty = maxB
          this.applyBoxRowShelvingQuantities(r)
          return
        }
        const rem = Number(r.remain) || 0
        const spb = Number(r.skuQuantityPerBox) || 0
        if (this.putawayUiMode === 'box') {
          const maxB = this.maxShelvingBoxes(r)
          let b = spb > 0 ? Math.min(maxB, Math.floor(rem / spb)) : 0
          r.shelvingBoxQty = b
          r.shelvingQuantity = Math.min(rem, b * spb)
        } else {
          const cur = Number(r.shelvingQuantity)
          r.shelvingQuantity = rem > 0 ? Math.min(rem, Number.isFinite(cur) ? cur : rem) : 0
        }
      })
    },
    onPutawayUiModeTabChange (key) {
      if (this.shelfModeLocked && this.lockedMode) {
        if (this.lockedMode === '按箱' && key !== 'box') return
        if (this.lockedMode === '按SKU' && key !== 'sku') return
      }
      this.putawayUiMode = key
      if (this.inboundModeIsBox && this.boxInboundRawBoxes.length) {
        this.rebuildLineRowsFromBoxes()
      }
      this.syncRowsForPutawayUiMode()
    },
    maxShelvingBoxes (record) {
      if (record.rowKind === 'box') {
        const bc = Number(record.inboundBoxCount) || 0
        let minB = bc
        for (const part of record.skuLineParts) {
          const spb = part.spb
          if (spb <= 0) return 0
          const rem = part.remain
          minB = Math.min(minB, Math.floor(rem / spb))
        }
        return Math.max(0, minB)
      }
      const spb = Number(record.skuQuantityPerBox) || 0
      if (spb <= 0) return 0
      const rem = Number(record.remain) || 0
      const bc = Number(record.inboundBoxCount) || 0
      return Math.min(bc, Math.floor(rem / spb))
    },
    formatShelvingPieces (record) {
      const n = Number(record.shelvingQuantity)
      return Number.isFinite(n) ? n : 0
    },
    onShelvingBoxQtyChange (record) {
      if (record.rowKind === 'box') {
        this.applyBoxRowShelvingQuantities(record)
        return
      }
      const spb = Number(record.skuQuantityPerBox) || 0
      const rem = Number(record.remain) || 0
      const maxB = this.maxShelvingBoxes(record)
      let b = Math.max(0, Math.floor(Number(record.shelvingBoxQty) || 0))
      if (b > maxB) b = maxB
      record.shelvingBoxQty = b
      record.shelvingQuantity = Math.min(rem, b * spb)
    },
    handleSubmit () {
      this.form.validateFields((err, values) => {
        if (err) return
        if (!this.inboundOrderId) {
          this.$message.error('请先加载入库单')
          return
        }
        if (!this.lineRows.length) {
          this.$message.error('请填写上架明细')
          return
        }
        const useAuto = !!values.useAutoLocation
        if (!useAuto && !this.selectedLocationId) {
          this.$message.error('请手动选择上架库位，或勾选自动分配')
          return
        }
        const details = []
        if (this.inboundModeIsBox) {
          if (this.putawayUiMode === 'box') {
            this.lineRows.forEach((r) => {
              if (r.rowKind !== 'box') return
              const b = Math.floor(Number(r.shelvingBoxQty) || 0)
              if (b <= 0) return
              for (const part of r.skuLineParts) {
                const sq = Math.min(part.remain, b * part.spb)
                if (sq > 0) {
                  details.push({
                    putawayLineType: '按箱',
                    shelvingQuantity: sq,
                    inboundBoxSkuLineId: part.inboundBoxSkuLineId
                  })
                }
              }
            })
          } else {
            this.lineRows.forEach((r) => {
              if (r.rowKind !== 'skuLine') return
              const sq = Number(r.shelvingQuantity) || 0
              if (sq <= 0) return
              details.push({
                putawayLineType: '按SKU',
                shelvingQuantity: sq,
                inboundBoxSkuLineId: r.inboundBoxSkuLineId
              })
            })
          }
        } else {
          this.lineRows.forEach((r) => {
            const sq = Number(r.shelvingQuantity) || 0
            if (sq <= 0) return
            details.push({
              putawayLineType: r.lineType || '按SKU',
              shelvingQuantity: sq,
              inboundDetailId: r.inboundDetailId
            })
          })
        }
        if (!details.length) {
          this.$message.error('上架数量须大于 0')
          return
        }
        const pc = (values.palletCode || '').trim()
        const fromLineIds = (this.lineRows || [])
          .map((r) => r && (r.inboundOrderId || r.InboundOrderId))
          .filter(Boolean)
        const fromBoxIds = (this.boxInboundRawBoxes || []).map((b) => b.mixInboundOrderId).filter(Boolean)
        const sourceInboundOrderIds = this.mergeOrderedSourceInboundIds(
          this.inboundOrderId,
          fromLineIds,
          fromBoxIds
        )
        const firstInboundId = (sourceInboundOrderIds[0] || this.inboundOrderId) || null
        const payload = {
          id: values.id,
          orderNo: values.orderNo,
          inboundOrderId: firstInboundId,
          sourceInboundOrderIds: sourceInboundOrderIds.length > 0 ? sourceInboundOrderIds : undefined,
          palletCode: pc || null,
          pallets: pc ? [{ palletCode: pc }] : [],
          useAutoLocation: useAuto,
          locationId: useAuto ? null : this.selectedLocationId,
          remark: values.remark,
          details
        }
        this.confirmLoading = true
        const api = this.isAdd ? wcsPutawayOrderAdd : wcsPutawayOrderEdit
        api(payload).then((res) => {
          if (res.success) {
            this.$message.success('保存成功')
            this.visible = false
            this.$emit('ok')
          } else this.$message.error(res.message)
        }).finally(() => {
          this.confirmLoading = false
        })
      })
    },
    handleCancel () {
      this.visible = false
      this.editingPutawayStatus = null
    }
  }
}
</script>

<style scoped>
/* 仅展示页签栏，明细表格在下方（与库存抽屉「库位库存明细/库存流水」布局一致） */
.putaway-shelf-mode-tabs ::v-deep .ant-tabs-content {
  display: none !important;
}
.putaway-shelf-mode-tabs__pane-placeholder {
  display: none;
}
.putaway-shelf-mode-tabs__hint {
  color: #fa8c16;
  font-size: 12px;
  margin-top: 0;
  margin-bottom: 8px;
}
.putaway-box-materials {
  font-size: 12px;
  line-height: 1.45;
  max-width: 268px;
}
.putaway-box-materials__line {
  margin-bottom: 2px;
}
.putaway-box-materials__line:last-child {
  margin-bottom: 0;
}
.putaway-box-materials__code {
  font-weight: 500;
  margin-right: 4px;
}
.putaway-box-materials__name {
  color: rgba(0, 0, 0, 0.65);
  margin-right: 4px;
}
.putaway-box-materials__spb {
  color: rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
.pallet-hint {
  color: #888;
  font-size: 12px;
  margin-top: 8px;
  line-height: 1.5;
}

.putaway-form-head {
  margin-bottom: 4px;
}

.putaway-inbound-load-group {
  width: 100%;
}

.putaway-pallet-row {
  margin-bottom: 4px;
}

.putaway-mix-inline-col {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.putaway-mix-inline {
  display: flex;
  align-items: center;
  gap: 8px;
}

.putaway-mix-inline__label {
  color: rgba(0, 0, 0, 0.65);
  font-size: 12px;
  white-space: nowrap;
}

.putaway-mix-inline__input {
  flex: 1;
  min-width: 180px;
}

.putaway-mix-inline__ok {
  margin-top: 6px;
  font-size: 12px;
  color: #52c41a;
}

.putaway-mix-inline__ok .anticon {
  margin-right: 6px;
}

.putaway-detail-form-item {
  margin-top: 8px;
}

.putaway-lines-table ::v-deep .ant-table-tbody > tr > td {
  vertical-align: top;
  padding-top: 10px;
  padding-bottom: 10px;
}

.putaway-shelving-cell__input-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
}

.putaway-shelving-cell__label {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  margin-right: 8px;
}

.putaway-shelving-cell__num {
  width: 88px !important;
}

.putaway-shelving-cell__unit {
  margin-left: 6px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}

.putaway-shelving-cell__equiv {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  line-height: 1.45;
  max-width: 220px;
}

.putaway-box-materials {
  max-width: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.putaway-box-materials__chip {
  background: #f5f5f5;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  padding: 5px 8px;
  line-height: 1.45;
  font-size: 12px;
}

.putaway-empty-hint {
  color: #999;
  margin-top: 12px;
  font-size: 13px;
}

.putaway-mode-hint-alert {
  margin-top: 12px;
}

.putaway-mode-hint-alert ::v-deep .ant-alert-description {
  font-size: 12px;
  line-height: 1.6;
}
</style>
