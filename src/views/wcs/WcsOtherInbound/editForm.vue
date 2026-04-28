<template>
  <div>
  <a-modal
    :title="isAdd ? '新增其它入库' : '编辑其它入库'"
    width="80%" 
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <a-form :form="form">
        <a-form-item style="display: none;">
          <a-input v-decorator="['id']" />
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="入库单号"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入入库单号" 
                v-decorator="['orderCode', {
                  rules: [{required: true, message: '请输入入库单号！'}]
                }]" 
                :disabled="true"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item v-show="false">
              <a-input v-decorator="['locationCode']" />
            </a-form-item>
            <a-form-item
              label="库位编码"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
              extra="选填；入库不再自动分配库位。实际上架库位请在「上架单」中指定或自动分配。"
            >
              <a-input-group compact>
                <a-input
                  read-only
                  :value="locationPickerLabel"
                  placeholder="可选；不选则入库单不指定库位"
                  style="width: calc(100% - 96px); cursor: pointer;"
                  @click="openLocationSelectModal"
                />
                <a-button type="primary" icon="environment" style="width: 96px;" @click="openLocationSelectModal">选择库位</a-button>
              </a-input-group>
              <a-button type="link" size="small" style="padding-left: 0; margin-top: 4px;" @click="clearLocationSelection">清空已选库位</a-button>
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="外部单号"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
            >
              <a-input v-decorator="['externalOrderNo']" placeholder="客户/上游单号（选填）" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item
              label="库位名称"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库位名称" 
                v-decorator="['locationName']" 
                :disabled="true"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item
              label="库区"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              has-feedback
            >
              <a-input
                placeholder="请输入库区" 
                v-decorator="['area']" 
                :disabled="true"
              />
            </a-form-item>
          </a-col>
        </a-row>

        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item
              label="入库模式"
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              extra="按SKU：逐行填写物料与数量。按箱：先加箱，再填写长/宽/高、箱数量及箱内各 SKU 单箱数量。"
            >
              <a-radio-group v-model="inboundMode" @change="onInboundModeChange">
                <a-radio value="按SKU">按SKU</a-radio>
                <a-radio value="按箱">按箱</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item style="display: none;">
          <a-input v-decorator="['status', { initialValue: '0' }]" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['operator']" />
        </a-form-item>
        <a-form-item style="display: none;">
          <a-input v-decorator="['inboundTime']" />
        </a-form-item>

        <!-- 按SKU：物料明细 -->
        <a-form-item
          v-if="inboundMode === '按SKU'"
          label="物料明细"
          :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
          :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
        >
          <div style="margin-bottom: 16px;">
            <a-button type="primary" @click="showMaterialSelectModal">
              <a-icon type="plus" /> 新增物料
            </a-button>
          </div>
          <a-table :columns="materialColumnsSku" :data-source="materialListData" rowKey="key" :pagination="false">
            <template slot="materialCode" slot-scope="text, record">
              <span>{{ record.materialCode }}</span>
            </template>
            <template slot="materialName" slot-scope="text, record">
              <span>{{ record.materialName }}</span>
            </template>
            <template slot="specification" slot-scope="text, record">
              <span>{{ record.specification }}</span>
            </template>
            <template slot="unit" slot-scope="text, record">
              <span>{{ record.unit }}</span>
            </template>
            <template slot="quantity" slot-scope="text, record, index">
              <a-input-number
                style="width: 100%;"
                placeholder="请输入数量"
                v-model="record.quantity"
                @change="(value) => handleQuantityChange(value, index)"
              />
            </template>
            <template slot="palletCode" slot-scope="text, record">
              <span style="color: rgba(0,0,0,.65);">{{ record.palletCode || '—' }}</span>
            </template>
            <template slot="action" slot-scope="text, record, index">
              <a @click="removeMaterialRow(index)">删除</a>
            </template>
          </a-table>
        </a-form-item>

        <!-- 按箱：箱明细 + 箱内 SKU -->
        <a-form-item
          v-if="inboundMode === '按箱'"
          label="按箱明细"
          :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
          :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
        >
          <div style="margin-bottom: 16px;">
            <a-button type="primary" @click="addBox">
              <a-icon type="plus" /> 新增箱
            </a-button>
          </div>
          <div v-if="boxListData.length === 0" style="color: rgba(0,0,0,.45); padding: 8px 0;">
            请点击「新增箱」添加箱，并填写长宽高、箱数量与箱内 SKU。
          </div>
          <div
            v-for="(box, bIdx) in boxListData"
            :key="box.key"
            style="margin-bottom: 16px; padding: 12px; border: 1px solid #e8e8e8; border-radius: 4px; background: #fafafa;"
          >
            <div style="font-weight: 500; margin-bottom: 8px;">第 {{ bIdx + 1 }} 箱</div>
            <div style="color: rgba(0,0,0,.45); font-size: 12px; margin-bottom: 4px;">箱尺寸（cm）</div>
            <a-row :gutter="8" style="margin-bottom: 8px;">
              <a-col :xs="24" :sm="6">
                <span class="box-field-label">长</span>
                <a-input-number v-model="box.boxLength" :min="0" :step="0.01" placeholder="长" class="box-field-input" />
              </a-col>
              <a-col :xs="24" :sm="6">
                <span class="box-field-label">宽</span>
                <a-input-number v-model="box.boxWidth" :min="0" :step="0.01" placeholder="宽" class="box-field-input" />
              </a-col>
              <a-col :xs="24" :sm="6">
                <span class="box-field-label">高</span>
                <a-input-number v-model="box.boxHeight" :min="0" :step="0.01" placeholder="高" class="box-field-input" />
              </a-col>
              <a-col :xs="24" :sm="6">
                <span class="box-field-label">箱数量</span>
                <a-input-number v-model="box.boxCount" :min="0.0001" class="box-field-input" />
              </a-col>
            </a-row>
            <a-row :gutter="8" style="margin-bottom: 8px;">
              <a-col :span="10">
                <span class="box-field-label wide">系统箱唛</span>
                <span class="box-system-label-readonly">
                  {{ formatSystemCartonLabelReadonly(box) }}
                </span>
              </a-col>
              <a-col :span="10">
                <span class="box-field-label wide">外部箱唛</span>
                <a-input v-model="box.externalCartonLabel" placeholder="选填" class="box-field-input wide" />
              </a-col>
              <a-col :span="4" style="text-align: right; line-height: 32px;">
                <a @click="removeBox(bIdx)">删除箱</a>
              </a-col>
            </a-row>
            <a-table
              :columns="boxSkuColumns"
              :data-source="box.skuLines"
              rowKey="key"
              :pagination="false"
              size="small"
            >
              <template slot="skuQty" slot-scope="text, row, skuIdx">
                <a-input-number
                  v-model="row.skuQuantityPerBox"
                  :min="0"
                  style="width: 100%;"
                />
              </template>
              <template slot="boxSkuAction" slot-scope="text, row, skuIdx">
                <a @click="removeBoxSkuLine(bIdx, skuIdx)">删除</a>
              </template>
            </a-table>
            <a-button type="dashed" size="small" style="margin-top: 8px;" @click="openMaterialForBox(bIdx)">
              <a-icon type="plus" /> 添加 SKU
            </a-button>
          </div>
        </a-form-item>

        <!-- 物料选择弹窗 -->
        <material-select-modal
          :visible="materialSelectVisible"
          @ok="handleMaterialSelectConfirm"
          @cancel="handleMaterialSelectCancel"
        />

        <a-row :gutter="16">
          <a-col :span="24">
            <a-form-item
              label="备注"
              :labelCol="{ xs: { span: 24 }, sm: { span: 3 } }"
              :wrapperCol="{ xs: { span: 24 }, sm: { span: 20 } }"
              has-feedback
            >
              <a-textarea
                placeholder="请输入备注" 
                v-decorator="['remark']"
                :rows="3"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>
  </a-modal>
  <location-select-modal
    :visible="locationSelectModalVisible"
    :location-list="locationList"
    :allow-clear="true"
    :selected-code="boundLocationCode"
    @pick="handleLocationPick"
    @clear="handleLocationClearPick"
    @cancel="handleLocationModalCancel"
  />
  </div>
</template>

<script>
import { wcsOtherInboundAdd, wcsOtherInboundEdit, wcsOtherInboundGenerateOrderNo, wcsOtherInboundGetById } from '@/api/modular/wcs/WcsOtherInbound'
import { wcsLocationList } from '@/api/modular/wcs/WcsLocation'
import materialSelectModal from '@/views/wcs/WcsMaterial/selectModal'
import locationSelectModal from '@/views/wcs/WcsLocation/locationSelectModal'

export default {
  components: {
    materialSelectModal,
    locationSelectModal
  },
  data () {
    return {
      labelCol: {
        xs: { span: 24 },
        sm: { span: 6 }
      },
      wrapperCol: {
        xs: { span: 24 },
        sm: { span: 16 }
      },
      visible: false,
      confirmLoading: false,
      isAdd: false,
      form: this.$form.createForm(this),
      locationList: [],
      inboundMode: '按SKU',
      materialListData: [],
      boxListData: [],
      materialSelectBoxIndex: null,
      materialColumnsSku: [
        {
          title: '序号',
          dataIndex: 'index',
          width: 60,
          customRender: (text, record, index) => index + 1
        },
        {
          title: '物料编码',
          dataIndex: 'materialCode',
          scopedSlots: { customRender: 'materialCode' }
        },
        {
          title: '物料名称',
          dataIndex: 'materialName',
          scopedSlots: { customRender: 'materialName' }
        },
        {
          title: '规格',
          dataIndex: 'specification',
          scopedSlots: { customRender: 'specification' }
        },
        {
          title: '单位',
          dataIndex: 'unit',
          scopedSlots: { customRender: 'unit' }
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '容器（托盘）码',
          dataIndex: 'palletCode',
          width: 120,
          scopedSlots: { customRender: 'palletCode' }
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        }
      ],
      boxSkuColumns: [
        {
          title: '序号',
          width: 50,
          customRender: (text, record, index) => index + 1
        },
        { title: '物料编码', dataIndex: 'materialCode' },
        { title: '物料名称', dataIndex: 'materialName' },
        { title: '规格', dataIndex: 'specification' },
        { title: '单位', dataIndex: 'unit', width: 60 },
        {
          title: '单箱数量',
          dataIndex: 'skuQuantityPerBox',
          width: 120,
          scopedSlots: { customRender: 'skuQty' }
        },
        {
          title: '操作',
          width: 70,
          scopedSlots: { customRender: 'boxSkuAction' }
        }
      ],
      // 物料选择弹窗相关
      materialSelectVisible: false,
      locationSelectModalVisible: false,
      locationPickerLabel: '',
      boundLocationCode: ''
    }
  },
  mounted () {
    this.getLocationList()
  },
  methods: {
    add () {
      this.isAdd = true
      this.visible = true
      this.form.resetFields()
      this.inboundMode = '按SKU'
      this.materialListData = []
      this.boxListData = []
      this.materialSelectBoxIndex = null
      this.refreshLocationPickerDisplay()
      // 每次打开弹窗都刷新库位，避免新增库位后下拉不更新
      this.getLocationList()
      // 生成单号
      wcsOtherInboundGenerateOrderNo().then((res) => {
        if (res.success) {
          this.form.setFieldsValue({
            orderCode: res.data
          })
        }
      })
    },

    edit (record) {
      this.isAdd = false
      this.visible = true
      this.confirmLoading = true
      this.materialSelectBoxIndex = null
      wcsOtherInboundGetById({ id: record.id }).then((res) => {
        if (!res.success || !res.data) {
          this.$message.error(res.message || '加载详情失败')
          this.confirmLoading = false
          return
        }
        const d = res.data
        this.getLocationList().then(() => {
          setTimeout(() => {
            const firstDet = d.details && d.details[0]
            this.form.setFieldsValue({
              id: d.id,
              orderCode: d.orderNo || d.orderCode,
              externalOrderNo: d.externalOrderNo,
              locationCode: record.locationCode || (firstDet && firstDet.locationCode),
              locationName: record.locationName || (firstDet && firstDet.locationName),
              area: record.area || (firstDet && firstDet.area),
              status: d.status,
              operator: d.operator,
              inboundTime: d.inboundTime,
              remark: d.remark
            })
            this.inboundMode = d.inboundMode || '按SKU'

            const locCode = record.locationCode || (firstDet && firstDet.locationCode)
            if (locCode) {
              this.handleLocationChange(locCode)
            } else {
              this.refreshLocationPickerDisplay()
            }

            if (this.inboundMode === '按箱') {
              this.materialListData = []
              this.boxListData = (d.boxes || []).map((b, i) => {
                const parsed = this.parseDimensionsFromLegacy(b.boxDimensions)
                return {
                key: b.id || `box-${i}-${Date.now()}`,
                sortIndex: b.sortIndex,
                boxLength: b.boxLength != null ? b.boxLength : parsed.l,
                boxWidth: b.boxWidth != null ? b.boxWidth : parsed.w,
                boxHeight: b.boxHeight != null ? b.boxHeight : parsed.h,
                boxCount: b.boxCount != null ? b.boxCount : 1,
                systemCartonLabel: b.systemCartonLabel || '',
                externalCartonLabel: b.externalCartonLabel || '',
                skuLines: (b.skuLines || []).map((sl, j) => ({
                  key: sl.id || `sl-${i}-${j}`,
                  materialId: sl.materialId,
                  materialCode: sl.materialCode,
                  materialName: sl.materialName,
                  specification: sl.specification,
                  unit: sl.unit,
                  skuQuantityPerBox: sl.skuQuantityPerBox != null ? sl.skuQuantityPerBox : 0
                }))
                }
              })
            } else {
              this.boxListData = []
              this.materialListData = (d.details || []).map((detail, index) => ({
                key: detail.id || index,
                materialId: detail.materialId,
                materialCode: detail.materialCode,
                materialName: detail.materialName,
                specification: detail.specification,
                unit: detail.unit,
                quantity: detail.quantity,
                palletCode: detail.palletCode
              }))
            }
            this.confirmLoading = false
          }, 100)
        })
      }).catch(() => {
        this.confirmLoading = false
      })
    },

    getLocationList () {
      return new Promise((resolve) => {
        wcsLocationList().then((res) => {
          if (res.success) {
            this.locationList = res.data
          }
          this.refreshLocationPickerDisplay()
          resolve()
        })
      })
    },

    refreshLocationPickerDisplay () {
      this.$nextTick(() => {
        const code = this.form.getFieldValue('locationCode')
        this.boundLocationCode = code || ''
        if (!code) {
          this.locationPickerLabel = ''
          return
        }
        const loc = this.locationList.find(i => i.locationCode === code)
        this.locationPickerLabel = loc ? `${loc.locationCode} - ${loc.locationName}` : String(code)
      })
    },

    openLocationSelectModal () {
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = true
    },

    handleLocationPick (record) {
      this.form.setFieldsValue({ locationCode: record.locationCode })
      this.handleLocationChange(record.locationCode)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },

    handleLocationClearPick () {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
      this.locationSelectModalVisible = false
    },

    handleLocationModalCancel () {
      this.locationSelectModalVisible = false
    },

    clearLocationSelection () {
      this.form.setFieldsValue({
        locationCode: undefined,
        locationName: '',
        area: ''
      })
      this.handleLocationChange(undefined)
      this.refreshLocationPickerDisplay()
    },

    onInboundModeChange () {
      if (this.inboundMode === '按SKU') {
        this.boxListData = []
      } else {
        this.materialListData = []
        if (this.boxListData.length === 0) {
          this.addBox()
        }
      }
    },

    /** 系统箱唛由服务端生成，界面只读展示 */
    formatSystemCartonLabelReadonly (box) {
      const v = box.systemCartonLabel
      if (v != null && String(v).trim()) return String(v).trim()
      return '保存后由系统自动分配'
    },

    parseDimensionsFromLegacy (str) {
      if (!str || !String(str).trim()) return { l: undefined, w: undefined, h: undefined }
      const s = String(str).replace(/×/g, 'x').replace(/\*/g, 'x')
      const parts = s.split(/[xX]+/).map(p => parseFloat(String(p).trim())).filter(n => !isNaN(n))
      if (parts.length >= 3) return { l: parts[0], w: parts[1], h: parts[2] }
      return { l: undefined, w: undefined, h: undefined }
    },

    addBox () {
      this.boxListData.push({
        key: `box-${Date.now()}-${Math.random()}`,
        sortIndex: this.boxListData.length,
        boxLength: undefined,
        boxWidth: undefined,
        boxHeight: undefined,
        boxCount: 1,
        externalCartonLabel: '',
        skuLines: []
      })
    },

    removeBox (index) {
      this.boxListData.splice(index, 1)
    },

    openMaterialForBox (boxIndex) {
      this.materialSelectBoxIndex = boxIndex
      this.materialSelectVisible = true
    },

    removeBoxSkuLine (boxIndex, skuIndex) {
      const box = this.boxListData[boxIndex]
      if (box && box.skuLines) {
        box.skuLines.splice(skuIndex, 1)
      }
    },

    // 显示物料选择弹窗（按SKU 明细）
    showMaterialSelectModal () {
      this.materialSelectBoxIndex = null
      this.materialSelectVisible = true
    },

    // 取消物料选择
    handleMaterialSelectCancel () {
      this.materialSelectVisible = false
      this.materialSelectBoxIndex = null
    },

    // 确认物料选择
    handleMaterialSelectConfirm (selectedMaterials) {
      if (this.materialSelectBoxIndex != null) {
        const bIdx = this.materialSelectBoxIndex
        const box = this.boxListData[bIdx]
        if (box) {
          selectedMaterials.forEach(material => {
            const dup = box.skuLines.findIndex(item => item.materialCode === material.materialCode)
            if (dup === -1) {
              box.skuLines.push({
                key: `sk-${Date.now()}-${Math.random()}`,
                materialId: material.id,
                materialCode: material.materialCode,
                materialName: material.materialName,
                specification: material.specification,
                unit: material.unit,
                skuQuantityPerBox: 0
              })
            }
          })
        }
        this.materialSelectBoxIndex = null
        this.materialSelectVisible = false
        return
      }

      selectedMaterials.forEach(material => {
        const existingIndex = this.materialListData.findIndex(item => item.materialCode === material.materialCode)
        if (existingIndex === -1) {
          this.materialListData.push({
            key: Date.now() + Math.random(),
            materialId: material.id,
            materialCode: material.materialCode,
            materialName: material.materialName,
            specification: material.specification,
            unit: material.unit,
            quantity: 0
          })
        }
      })
      this.materialSelectVisible = false
    },

    // 删除物料行
    removeMaterialRow (index) {
      this.materialListData.splice(index, 1)
    },

    // 处理数量变化
    handleQuantityChange (value, index) {
      if (this.materialListData[index]) {
        this.materialListData[index] = {
          ...this.materialListData[index],
          quantity: value
        }
      }
    },

    handleLocationChange (locationCode) {
      if (!locationCode) {
        this.form.setFieldsValue({
          locationName: '',
          area: ''
        })
        this.refreshLocationPickerDisplay()
        return
      }
      const location = this.locationList.find(item => item.locationCode === locationCode)
      if (location) {
        this.form.setFieldsValue({
          locationName: location.locationName,
          area: location.area
        })
      }
      this.refreshLocationPickerDisplay()
    },

    computeBoxTotalQuantity () {
      let sum = 0
      this.boxListData.forEach(box => {
        const perBox = (box.skuLines || []).reduce((s, l) => s + (Number(l.skuQuantityPerBox) || 0), 0)
        sum += (Number(box.boxCount) || 0) * perBox
      })
      return sum
    },

    handleSubmit () {
      this.confirmLoading = true
      this.form.validateFields((errors, values) => {
        if (!errors) {
          const location = values.locationCode
            ? this.locationList.find(item => item.locationCode === values.locationCode)
            : null

          if (this.inboundMode === '按SKU') {
            if (this.materialListData.length === 0) {
              this.$message.error('请至少添加一条物料明细')
              this.confirmLoading = false
              return
            }
            const badQty = this.materialListData.some(item => !item.quantity || item.quantity <= 0)
            if (badQty) {
              this.$message.error('请填写大于 0 的数量')
              this.confirmLoading = false
              return
            }
          } else {
            if (this.boxListData.length === 0) {
              this.$message.error('请至少添加一箱')
              this.confirmLoading = false
              return
            }
            for (let i = 0; i < this.boxListData.length; i++) {
              const box = this.boxListData[i]
              if (!box.boxLength || box.boxLength <= 0 || !box.boxWidth || box.boxWidth <= 0 || !box.boxHeight || box.boxHeight <= 0) {
                this.$message.error(`第 ${i + 1} 箱请填写长、宽、高（均须大于 0）`)
                this.confirmLoading = false
                return
              }
              if (!box.boxCount || box.boxCount <= 0) {
                this.$message.error(`第 ${i + 1} 箱箱数量须大于 0`)
                this.confirmLoading = false
                return
              }
              if (!box.skuLines || box.skuLines.length === 0) {
                this.$message.error(`第 ${i + 1} 箱请至少添加一条 SKU`)
                this.confirmLoading = false
                return
              }
              const badSku = box.skuLines.some(l => !l.skuQuantityPerBox || l.skuQuantityPerBox <= 0)
              if (badSku) {
                this.$message.error(`第 ${i + 1} 箱存在单箱数量未填写或无效`)
                this.confirmLoading = false
                return
              }
            }
          }

          const totalQuantity = this.inboundMode === '按SKU'
            ? this.materialListData.reduce((sum, item) => sum + (item.quantity || 0), 0)
            : this.computeBoxTotalQuantity()

          const submitData = {
            id: values.id,
            orderNo: values.orderCode,
            externalOrderNo: values.externalOrderNo,
            inboundMode: this.inboundMode,
            inboundType: '其它入库',
            supplier: '',
            inboundDate: new Date().toISOString(),
            status: '0',
            totalQuantity: totalQuantity,
            description: '',
            remark: values.remark
          }

          if (this.inboundMode === '按SKU') {
            submitData.details = this.materialListData.map(item => ({
              materialId: item.materialId,
              materialCode: item.materialCode,
              materialName: item.materialName,
              specification: item.specification,
              locationId: location ? location.id : null,
              locationCode: location ? values.locationCode : null,
              locationName: location ? values.locationName : null,
              quantity: item.quantity,
              unit: item.unit,
              batchNo: '',
              remark: ''
            }))
          } else {
            submitData.details = []
            submitData.boxes = this.boxListData.map((box, idx) => ({
              sortIndex: idx,
              boxLength: Number(box.boxLength),
              boxWidth: Number(box.boxWidth),
              boxHeight: Number(box.boxHeight),
              boxCount: box.boxCount,
              systemCartonLabel: box.systemCartonLabel ? String(box.systemCartonLabel).trim() : null,
              externalCartonLabel: box.externalCartonLabel ? String(box.externalCartonLabel).trim() : null,
              skuLines: (box.skuLines || []).map(sl => ({
                materialId: sl.materialId,
                skuQuantityPerBox: sl.skuQuantityPerBox,
                unit: sl.unit || null,
                batchNo: null,
                remark: null
              }))
            }))
          }

          const apiMethod = this.isAdd ? wcsOtherInboundAdd : wcsOtherInboundEdit
          apiMethod(submitData).then((res) => {
            if (res.success) {
              this.$message.success(this.isAdd ? '新增成功' : '编辑成功')
              this.visible = false
              this.$emit('ok')
              this.form.resetFields()
              this.materialListData = []
              this.boxListData = []
              this.inboundMode = '按SKU'
              this.materialSelectBoxIndex = null
              this.refreshLocationPickerDisplay()
            } else {
              this.$message.error((this.isAdd ? '新增失败：' : '编辑失败：') + res.message)
            }
          }).catch((err) => {
            this.$message.error('操作失败：' + err.message)
          }).finally(() => {
            this.confirmLoading = false
          })
        } else {
          this.confirmLoading = false
        }
      })
    },

    handleCancel () {
      this.form.resetFields()
      this.materialListData = []
      this.boxListData = []
      this.inboundMode = '按SKU'
      this.materialSelectBoxIndex = null
      this.refreshLocationPickerDisplay()
      this.visible = false
    }
  }
}
</script>

<style scoped>
.box-field-label {
  display: inline-block;
  width: 56px;
  vertical-align: middle;
}
.box-field-label.wide {
  width: 72px;
}
.box-field-input {
  width: calc(100% - 60px);
  vertical-align: middle;
}
.box-field-input.wide {
  width: calc(100% - 76px);
}
.box-system-label-readonly {
  display: inline-block;
  width: calc(100% - 76px);
  line-height: 32px;
  vertical-align: middle;
  color: rgba(0, 0, 0, 0.65);
}
</style>
