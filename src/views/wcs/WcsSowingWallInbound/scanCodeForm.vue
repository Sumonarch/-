<template>
  <a-modal
    title="扫码新增播种墙入库"
    width="90%"
    :visible="visible"
    :confirmLoading="confirmLoading"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-spin :spinning="confirmLoading">
      <!-- 扫码输入区域 -->
      <div style="display: flex; margin-bottom: 20px;">
        <a-input
          v-model="scanCode"
          placeholder="请扫描物料条码"
          style="flex: 1;"
          ref="scanInput"
          @keyup.enter="handleScan"
        />
        <a-button type="primary" style="margin-left: 10px;" @click="handleScanComplete">
          确认扫描完成
        </a-button>
      </div>

      <!-- 物料明细列表 -->
      <div style="margin-bottom: 20px;">
        <h3>扫码物料明细</h3>
        <a-table :columns="materialColumns" :data-source="materialList" rowKey="materialCode" :pagination="false">
          <template slot="quantity" slot-scope="text, record, index">
            <a-input-number
              v-model="record.quantity"
              style="width: 100%;"
              @change="handleQuantityChange(index, $event)"
            />
          </template>
          <template slot="action" slot-scope="text, record, index">
            <a @click="removeMaterial(index)">删除</a>
          </template>
        </a-table>
      </div>

      <!-- 库位显示区域 -->
      <div>
        <h3>库位选择（选填，不选则审核入库时自动分配）</h3>
        <div class="location-container">
          <!-- 第一行：A2-1-1-1至A2-1-1-5 -->
          <div class="location-row">
            <div
              v-for="i in 5"
              :key="`B-1-1-${i}`"
              class="location-item"
              :class="{ active: selectedLocation === `B-1-1-${i}` }"
              :style="{ backgroundColor: locationColors[`B-1-1-${i}`] || (selectedLocation === `B-1-1-${i}` ? '#1890ff' : '') }"
              @click="selectLocation({ code: `B-1-1-${i}`, name: `库位B-1-1-${i}` })"
              :disabled="true"
            >
              B-1-1-{{ i }}
            </div>
          </div>
          <!-- 第二行：A2-1-2-1至A2-1-2-5 -->
          <div class="location-row">
            <div
              v-for="i in 5"
              :key="`B-1-2-${i}`"
              class="location-item"
              :class="{ active: selectedLocation === `B-1-2-${i}` }"
              :style="{ backgroundColor: locationColors[`B-1-2-${i}`] || (selectedLocation === `B-1-2-${i}` ? '#1890ff' : '') }"
              @click="selectLocation({ code: `B-1-2-${i}`, name: `库位B-1-2-${i}` })"
              :disabled="true"
            >
              B-1-2-{{ i }}
            </div>
          </div>
          <!-- 第三行 -->
          <div class="location-row">
            <div
              v-for="i in 5"
              :key="`B-1-3-${i}`"
              class="location-item"
              :class="{ active: selectedLocation === `B-1-3-${i}` }"
              :style="{ backgroundColor: locationColors[`B-1-3-${i}`] || (selectedLocation === `B-1-3-${i}` ? '#1890ff' : '') }"
              @click="selectLocation({ code: `B-1-3-${i}`, name: `库位B-1-3-${i}` })"
              :disabled="true"
            >
              B-1-3-{{ i }}
            </div>
          </div>
          <!-- 第四行 -->
          <div class="location-row">
            <div
              v-for="i in 5"
              :key="`B-1-4-${i}`"
              class="location-item"
              :class="{ active: selectedLocation === `B-1-4-${i}` }"
              :style="{ backgroundColor: locationColors[`B-1-4-${i}`] || (selectedLocation === `B-1-4-${i}` ? '#1890ff' : '') }"
              @click="selectLocation({ code: `B-1-4-${i}`, name: `库位B-1-4-${i}` })"
              :disabled="true"
            >
              B-1-4-{{ i }}
            </div>
          </div>
        </div>
      </div>
    </a-spin>
  </a-modal>
</template>

<script>
import { wcsSowingWallInboundAdd, wcsSowingWallInboundGenerateOrderNo, wcsSowingWallInboundCallWebSocket, wcsSowingWallInboundGetEmptyLocation,location_notify } from '@/api/modular/wcs/WcsSowingWallInbound'
import { wcsMaterialPage } from '@/api/modular/wcs/WcsMaterial'
import { wcsLocationPage } from '@/api/modular/wcs/WcsLocation'
import { message } from 'ant-design-vue'

export default {
  name: 'scanCodeForm',
  data() {
    return {
      visible: false,
      confirmLoading: false,
      scanCode: '',
      materialList: [],
      locationList: [],
      selectedLocation: '',
      orderCode: '',
      locationColors: {},
      materialColumns: [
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
          title: '单位',
          dataIndex: 'unit'
        },
        {
          title: '数量',
          dataIndex: 'quantity',
          scopedSlots: { customRender: 'quantity' }
        },
        {
          title: '操作',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' },
          width: 80
        }
      ]
    }
  },
  mounted() {
    this.loadLocationList()
  },
  methods: {
    show() {
      this.visible = true
      this.scanCode = ''
      this.materialList = []
      this.selectedLocation = ''
      this.locationColors = {}
      this.getOrderNo()
      // 自动聚焦到扫码输入框
      this.$nextTick(() => {
        this.$refs.scanInput.focus()
      })
    },
    loadLocationList() {
      wcsLocationPage({ pageNo: 1, pageSize: 20 }).then(res => {
        if (res.success && res.data && res.data.rows) {
          this.locationList = res.data.rows.map(item => ({
            id: item.id,
            code: item.locationCode,
            name: item.locationName
          }))
        }
      })
    },
    getOrderNo() {
      wcsSowingWallInboundGenerateOrderNo().then(res => {
        if (res.success && res.data) {
          this.orderCode = res.data
        }
      })
    },
    handleScan() {
      if (this.scanCode) {
        // 根据条码查询物料信息
        this.getMaterialByCode(this.scanCode)
        
      }
    },
    getMaterialByCode(barcode) {
      // 调用API查询物料，使用分页查询
      wcsMaterialPage({
        code: barcode,
        pageNo: 1,
        pageSize: 20
      }).then(res => {
        
        if (res.success && res.data && res.data.rows && res.data.rows.length > 0) {
          // 获取返回的第一个物料
          const materialData = res.data.rows[0]
          const mid = materialData.id != null ? materialData.id : materialData.Id
          if (!mid) {
            message.error('物料数据缺少主键，无法入库')
            this.scanCode = ''
            return
          }
          const material = {
            materialId: mid,
            materialCode: materialData.materialCode,
            materialName: materialData.materialName,
            specification: materialData.specification,
            unit: materialData.unit,
            quantity: 1
          }
          
          // 检查是否已存在该物料
          const existingIndex = this.materialList.findIndex(item => item.materialCode === material.materialCode)
          if (existingIndex >= 0) {
            // 如果已存在，增加数量
            this.materialList[existingIndex].quantity += 1
          } else {
            // 否则添加新物料
            this.materialList.push(material)
          }
          
          this.scanCode = ''
          // 重新聚焦到输入框
          this.$nextTick(() => {
            this.$refs.scanInput.focus()
          })
          // 扫码完成后的逻辑-触发灯光显示
          this.handleScanComplete();
        } else {
          // 没查询到物料，显示红色报警提示
          message.error({
            content: `未找到编码为 ${barcode} 的物料`,
            duration: 2
          })
          this.scanCode = ''
          // 重新聚焦到输入框
          this.$nextTick(() => {
            this.$refs.scanInput.focus()
          })
        }
      }).catch(err => {
        // 查询出错，显示红色报警提示
        console.error('查询物料失败：', err)
        message.error({
          content: '查询物料失败：' + err.message,
          duration: 2
        })
        this.scanCode = ''
        // 重新聚焦到输入框
        this.$nextTick(() => {
          this.$refs.scanInput.focus()
        })
      })
    },
    handleQuantityChange(index, value) {
      this.materialList[index].quantity = value
    },
    removeMaterial(index) {
      this.materialList.splice(index, 1)
    },
    selectLocation(location) {
      this.selectedLocation = location.code
    },
    handleScanComplete() {
      // 扫码完成后的逻辑
      message.success('扫码完成');
      const colors = this.getRandomColor()
      
       // 调用获取没有货的库位接口
      // wcsSowingWallInboundGetEmptyLocation().then(res => {
      //   if (res.success && res.data) {
      //       //改变前端按钮颜色
      //       this.setLocationColor(res.data.locationCode, colors);
      //      // 调库位判断
      //      const locationCodes={"code": res.data.locationCode }
      //       location_notify(locationCodes).then(res => {
      //           //message.error('播种墙亮灯成功');
      //         }).catch(err => {
      //           //message.error('播种墙亮灯失败');
      //         });
      //       // 准备请求数据
      //       const requestData = 
      //       {
      //             "func": "control",
      //             "location": [
      //                 {
      //                   "code":res.data.locationCode,
      //                   "lamplight": {
      //                     "color": colors
      //                   }
      //                 }
      //             ]
      //         };
      //       // 调用播种墙亮灯接口
      //       this.callWebSocket(requestData);
      //   }
      // }).catch(err => {
      //   console.error('获取没有货的库位失败：', err);
      // });
    },
    callWebSocket(requestData) {
      
      // 调用接口
      wcsSowingWallInboundCallWebSocket(requestData).then(res => {
        //message.error('播种墙亮灯成功');
      }).catch(err => {
        message.error('播种墙亮灯失败');
      });
    },
    setLocationColor(locationCode, color) {
      // 设置库位颜色
      this.$set(this.locationColors, locationCode, color);
    },
    // 随机获取数组中的一个颜色
     getRandomColor() {
      const colors = ['green', 'red', 'blue', 'purple', 'cyan', 'yellow','orange','white'];
      const randomIndex = Math.floor(Math.random() * colors.length);
      return colors[randomIndex];
    },
    handleSubmit() {
      if (this.materialList.length === 0) {
        this.$message.warning('请先扫码添加物料')
        return
      }
      this.confirmLoading = true
      const matchedLoc = this.selectedLocation
        ? this.locationList.find(l => l.code === this.selectedLocation)
        : null
      const details = this.materialList.map(item => ({
        materialId: item.materialId,
        materialCode: item.materialCode,
        materialName: item.materialName,
        specification: item.specification,
        locationId: matchedLoc ? matchedLoc.id : null,
        locationCode: this.selectedLocation || null,
        quantity: item.quantity,
        unit: item.unit,
        batchNo: '',
        remark: ''
      }))
      const totalQuantity = this.materialList.reduce((sum, item) => sum + item.quantity, 0)
      const submitData = {
        orderNo: this.orderCode,
        inboundType: '播种墙入库',
        supplier: '',
        inboundDate: new Date().toISOString(),
        status: '0',
        totalQuantity: totalQuantity,
        description: '',
        remark: '',
        details: details
      }
      
      wcsSowingWallInboundAdd(submitData).then((res) => {
        this.confirmLoading = false
        if (res.success) {
          this.$message.success('新增成功')
          this.$emit('ok')
          this.handleCancel()
        } else {
          this.$message.error('新增失败：' + res.message)
        }
      }).catch((err) => {
        this.confirmLoading = false
        this.$message.error('新增错误：' + err.message)
      })
    },
    handleCancel() {
      this.visible = false
      this.scanCode = ''
      this.materialList = []
      this.selectedLocation = ''
      this.$emit('cancel')
    }
  }
}
</script>

<style scoped>
.location-container {
  margin-top: 10px;
}

.location-row {
  display: flex;
  margin-bottom: 10px;
}

.location-item {
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  padding: 10px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s;
  flex: 1;
  margin-right: 10px;
  min-width: 80px;
}

.location-item:last-child {
  margin-right: 0;
}

.location-item:hover {
  border-color: #1890ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}

.location-item.active {
  background-color: #1890ff;
  color: white;
  border-color: #1890ff;
}

.location-item[disabled] {
  cursor: not-allowed;
  opacity: 0.6;
  pointer-events: none;
}
</style>