<template>
  <div>
    <div id="printContainer" style="display: none;"></div>
    <x-card>
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="店铺名称">
                <a-input v-model="queryParam.name" allow-clear placeholder="请输入店铺名称" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="订单状态">
                <a-select v-model="queryParam.status" allow-clear placeholder="请选择订单状态">
                  <a-select-option v-for="item in orderStatus" :key="item.code" :value="item.code">
                    {{ item.value }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.batchCode" allow-clear placeholder="请输入波次号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="货柜编码">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入货柜编码" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="推单时间">
                <a-range-picker v-model="dateRange" @change="onDateChange" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="审核状态">
                <a-select v-model="queryParam.isAudited" allow-clear placeholder="全部">
                  <a-select-option :value="true">已审核</a-select-option>
                  <a-select-option :value="false">未审核</a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="handleOk()">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetQuery()">重置</a-button>
            </a-col>
          </a-row>
        </a-form>
      </div>
    </x-card>
    <a-card :bordered="false">
      <div class="order-toolbar">
        <a-button type="primary" @click="handleImport" icon="upload">导入</a-button>
        <a-button type="primary" class="toolbar-btn" @click="$refs.routePriority.show()" icon="plus-square">生成波次</a-button>
        <a-button type="primary" class="toolbar-btn" :disabled="!hasSelected" @click="handleBatchAudit" icon="check-circle">批量审核</a-button>
        <a-button type="primary" class="toolbar-btn" :disabled="!hasSelected" @click="handleCreateWaveAndPrint" icon="printer">按订单生成波次</a-button>
        <!-- <a-button 
          type="primary" 
          icon="download" 
          @click="handleExport"
          title="导出当前查询条件下的所有数据（请先点击查询筛选数据）"
          style="margin-left: 10px"
        >
          导出查询结果
        </a-button>
        <a-button 
          @click="handleExportSelected" 
          icon="download" 
          type="primary" 
          style="margin-left: 10px"
          :disabled="!hasSelected"
        >
          选择导出
        </a-button> -->
        <a-button class="toolbar-btn" type="danger" :disabled="!hasSelected" v-if="hasPerm('sssorder:delete')"
          @click="batchDelete">
          <a-icon type="delete" />批量删除
        </a-button>
        <span style="margin-left: 8px" v-if="hasSelected">
          {{ `已选择 ${selectedRowKeys.length} 条记录` }}
        </span>
      </div>

      <div class="table-container">
        <a-table ref="table" :columns="columns" :data-source="tableData" :rowKey="record => record.id" :row-selection="{ 
          selectedRowKeys: selectedRowKeys, 
          selectedRows: selectedRows,
          onChange: onSelectChange 
        }" :loading="loading" :expandIconAsCell="true" :expandIconColumnIndex="0" :pagination="pagination"
          @change="handleTableChange">
          <!-- 主表操作列 -->
          <span slot="action" slot-scope="text, record">
            <a-popconfirm v-if="hasPerm('sssorder:delete')" placement="topRight" title="确认删除？"
              @confirm="() => singleDelete(record)">
              <a>删除</a>
            </a-popconfirm>
          </span>
          <span slot="mustReplenish" slot-scope="text">
            <a-badge :status="text ? 'success' : 'default'" :text="text ? '是' : '否'" />
          </span>
          <span slot="orderStatus" slot-scope="text">
            <a-tag :color="orderStatusColor(text)">{{ orderStatusFilter(text) }}</a-tag>
          </span>
          <span slot="isAudited" slot-scope="text">
            <a-tag :color="text !== false ? 'green' : 'orange'">{{ text !== false ? '已审核' : '未审核' }}</a-tag>
          </span>
          <span slot="errorMsg" slot-scope="text,record">
            <div 
              :style="{ 
                color: hasChildError(record) ? 'red' : (text ? 'red' : 'black'),
                cursor: hasChildError(record) ? 'pointer' : 'default'  // 有子项错误时显示指针，提示可展开
              }"
            >
              <!-- 优先级：子项有错误 → 显示“展开查看”；否则 → 显示父项自身错误或“无” -->
              {{ hasChildError(record) ? '展开查看' : (text || '无') }}
            </div>
          </span>
          <span slot="batchCodeLink" slot-scope="text, record">
            <a
              v-if="record.batchId"
              @click="$refs.batchDetailForm.show(record.batchId)"
            >{{ text || (record.batch && record.batch.batchCode) || '—' }}</a>
            <span v-else>{{ text || (record.batch && record.batch.batchCode) || '—' }}</span>
          </span>

          <!-- 嵌套子表格 - 订单详情 -->
          <template slot="expandedRowRender" slot-scope="record">
            <a-table :columns="innerColumns" :data-source="record.orderDetails" :pagination="false" size="small">
              <span slot="isLowPrice" slot-scope="text">
                <a-badge :status="text ? 'success' : 'default'" :text="text ? '是' : '否'" />
              </span>
              <span slot="errorMsg" slot-scope="text">
                <div :style="{ color: text ? 'red' : 'black' }">{{ text || '无' }}</div>
              </span>
            </a-table>
          </template>
        </a-table>
      </div>
      <import-form ref="importForm" @ok="handleOk" />
      <route-priority ref="routePriority" @ok="handleOk" />
      <detail-form ref="batchDetailForm" />
    </a-card>
  </div>
</template>

<script>
  import { XCard } from '@/components'
  import { sssOrderPage, sssOrderDelete, sssOrderAudit } from '@/api/modular/sss/orderManage'
  import { sssBatchCreateFromOrders, getPrintData } from '@/api/modular/sss/batchManage'
  import JsBarcode from 'jsbarcode'
  import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'
  import importForm from './importForm'
  import routePriority from './routePriority'
  import detailForm from '../batch/detailForm'
  import moment from 'moment'; // 导入 moment

  export default {
    components: {
      XCard,
      importForm,
      routePriority,
      detailForm
    },

    data() {
      return {
        pagination: {
          current: 1,
          pageSize: 20,
          total: 0,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100', '200', '500'],
          showTotal: total => `共 ${total} 条`
        },
        orderStatus: [], // 订单状态
        dateRange: [], // 时间范围
        queryParam: {},
        tableData: [],
        loading: false,
        selectedRowKeys: [],
        selectedRows: [],

        // 主表列定义
        columns: [
          {
            title: '错误信息',
            dataIndex: 'errorMsg',
            width: 200,
            scopedSlots: { customRender: 'errorMsg' }
          },
          {
            title: '波次号',
            dataIndex: 'batch.batchCode',
            width: 120,
            scopedSlots: { customRender: 'batchCodeLink' }
          },
          {
            title: '播种状态',
            dataIndex: 'orderStatus',
            scopedSlots: { customRender: 'orderStatus' },
            width: 110, // 标签类显示，预留标签间距
          },
          {
            title: '审核状态',
            dataIndex: 'isAudited',
            width: 90,
            scopedSlots: { customRender: 'isAudited' },
          },
          {
            title: '分拣单号',
            dataIndex: 'sortingNo',
            width: 120, // 短编码类，固定窄宽
          },
          {
            title: '货柜编码',
            dataIndex: 'cabinetCode',
            width: 110,
          },
          {
            title: '三方设备号',
            dataIndex: 'thirdPartyDeviceNo',
            width: 140, // 设备号略长，适度加宽
          },
          {
            title: '店铺名称',
            dataIndex: 'shopName',
            width: 150, // 名称类预留一定长度
          },
          {
            title: '店铺地址',
            dataIndex: 'shopAddress',
            width: 260, // 长文本列，分配最大宽度
          },
          {
            title: '推单时间',
            dataIndex: 'pushTime',
            width: 140, // 日期时间格式（如“2024-05-20 14:30”）固定宽度
          },
            {
            title: '完成时间',
            dataIndex: 'completeTime',
            width: 140, // 同推单时间，保持格式统一
          },
          {
            title: '点位等级',
            dataIndex: 'pointLevel',
            width: 90, // 短文本/等级类，窄宽足够
          },
          {
            title: '可补货周期',
            dataIndex: 'replenishCycle',
            width: 110,
          },
          {
            title: '可补货时间范围',
            dataIndex: 'replenishTimeRange',
            width: 140, // 时间范围（如“09:00-18:00”）需足够宽度
          },
          
          {
            title: '必盘补货',
            dataIndex: 'mustReplenish',
            scopedSlots: { customRender: 'mustReplenish' },
            width: 90, // 布尔值显示（是/否），窄宽
          },
        ],

        // 子表格列定义 - 订单详情
        innerColumns: [
          {
            title: '错误信息',
            dataIndex: 'errorMsg',
            width: 130,
            scopedSlots: { customRender: 'errorMsg' }
          },
          {
            title: '货道号',
            dataIndex: 'channelNo',
            width: 80, // 短编号（如“1-01”），窄宽
          },
          {
            title: '商品名称',
            dataIndex: 'productName',
            width: 150,
          },
          {
            title: '商品编码',
            dataIndex: 'productCode',
            width: 130, // 编码类长度适中
          },
          {
            title: '商品条码',
            dataIndex: 'productBarcode',
            width: 150, // 条码通常比编码长，适度加宽
          },
          {
            title: '库存',
            dataIndex: 'stock',
            width: 80, // 纯数字，窄宽足够
          }, 
          {
            title: '待补货',
            dataIndex: 'replenishedQuantity',
            width: 80, // 数字类，统一窄宽
          },
          {
            title: '已完成播种数量',
            dataIndex: 'completeQuantity',
            width: 120, // 列名较长，需分配足够宽度避免换行
          },
          {
            title: '低价品',
            dataIndex: 'isLowPrice',
            scopedSlots: { customRender: 'isLowPrice' },
            width: 80, // 布尔值显示，窄宽
          },
        ],
      }
    },

    computed: {
      hasSelected() {
        return this.selectedRowKeys.length > 0;
      }
    },
    created() {
      this.sysDictTypeDropDown()
      this.loadTableData()
      if (hasPerm('sssorder:delete')) {
        this.columns.push({
          title: '操作',
          width: '150px',
          dataIndex: 'action',
          scopedSlots: { customRender: 'action' }
        })
      }
    },

    methods: {
      /**
       * 判断当前父项的子项是否存在错误信息
       * @param {Object} parentRecord 父项记录
       * @returns {boolean} 是否有子项存在错误
       */
      hasChildError(parentRecord) {
        // 防止子项数据不存在导致的报错
        if (!parentRecord?.orderDetails || parentRecord.orderDetails.length === 0) {
          return false;
        }
        // 检查是否有任意子项的errorMsg不为空
        return parentRecord.orderDetails.some(child => 
          child.errorMsg && child.errorMsg.trim() !== ''
        );
      },

      // 统一加载数据
      async loadTableData(pager = { current: 1, pageSize: 20 }) {
        this.loading = true
        try {
          const parameter = {
            pageNo: pager.current,
            pageSize: pager.pageSize,
            ...this.queryParam
          }
          const res = await sssOrderPage(parameter)
          this.tableData = res.data.rows

          // ★★★ 更新分页
          this.pagination = {
            ...this.pagination,
            current: res.data.pageNo,
            pageSize: res.data.pageSize,
            total: res.data.totalRows
          }
        } catch (err) {
          this.$message.error('加载数据失败：' + err.message)
        } finally {
          this.loading = false
        }
      },

      // 分页/条数变化回调
      handleTableChange(pagination) {
        this.loadTableData(pagination)
      },

      /**
       * 日期范围变更
       */
      onDateChange(date, dateString) {
        this.queryParam.CreatedTime = dateString[0] ? dateString[0] + ' 00:00:00' : null
        this.queryParam.CompletedTime = dateString[1] ? dateString[1] + ' 23:59:59' : null
      },

      /**
       * 获取字典数据
       */
      sysDictTypeDropDown() {
        sysDictTypeDropDown({ code: 'sss_order_status' }).then((res) => {
          this.orderStatus = res.data
        })
      },
      /**
       * 订单状态转换
       */
      orderStatusFilter(value) {
        const values = this.orderStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].value
        }
      },
      orderStatusColor(value) {
        const values = this.orderStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].color
        }
      },

      /**
       * 导入
       */
      handleImport() {
        this.$refs.importForm.show()
      },

      /**
       * 导出全部
       */
      async handleExport() {
        this.loading = true
        try {
          const response = await sssOrderExport(this.queryParam)
          this.downloadFile(response, `订单数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
        } catch (error) {
          this.$message.error('导出失败：' + error.message)
        } finally {
          this.loading = false
        }
      },

      /**
       * 导出选中
       */
      async handleExportSelected() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请先选择要导出的数据')
          return
        }
        this.loading = true
        try {
          const paramIds = this.selectedRowKeys.map(d => ({ id: d }))
          const response = await sssOrderExportSelected(paramIds)
          this.downloadFile(response, `选中订单数据_${new Date().toLocaleString('zh-CN').replace(/[^\d]/g, '')}.xlsx`)
        } catch (error) {
          this.$message.error('导出失败：' + error.message)
        } finally {
          this.loading = false
        }
      },

      /**
       * 下载文件通用方法
       */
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
        this.$message.success('导出成功')
      },

      /**
       * 单个删除
       */
      singleDelete(record) {
        // // 检查订单状态是否为6（未开始）
        // if (record.orderStatus !== 6 && record.orderStatus !== 5) {
        //   this.$message.warning('只能删除未开始状态的订单！');
        //   return;
        // }

        const param = [{ 'id': record.id }]
        this.sssOrderDelete(param)
      },
      /**
       * 批量删除
       */
      batchDelete() {
        // //所有选中订单必须是 5 或 6 才能删除
        // const canDelete = this.selectedRows.every(record => record.orderStatus === 6 || record.orderStatus === 5);
        // if (!canDelete) {
        //   this.$message.warning('只能删除未开始状态的订单！');
        //   return;
        // }

        const paramIds = this.selectedRowKeys.map((d) => ({ 'id': d }))
        this.sssOrderDelete(paramIds)
      },
      /**
       * 删除
       */
      sssOrderDelete(param) {
        this.loading = true
        sssOrderDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.selectedRowKeys = []
            this.selectedRows = []
            this.handleOk()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        }).finally(() => {
          this.loading = false
        })
      },

      // 查询 & 重置
      handleOk() {
        this.loadTableData({ current: 1, pageSize: this.pagination.pageSize })
      },
      resetQuery() {
        this.queryParam = {}
        this.dateRange = []
        this.selectedRowKeys = []
        this.selectedRows = []
        //this.initDateRange()
        this.loadTableData({ current: 1, pageSize: this.pagination.pageSize })
      },

      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      },

      handleBatchAudit() {
        if (!this.hasSelected) return
        const unaudited = this.selectedRows.filter(r => r.isAudited === false)
        if (!unaudited.length) {
          this.$message.warning('所选订单均已审核')
          return
        }
        const bad = unaudited.filter(r => r.batchId || r.orderStatus !== 6)
        if (bad.length) {
          this.$message.warning('只能审核「未生成波次」的订单')
          return
        }
        this.loading = true
        const paramIds = unaudited.map(r => ({ id: r.id }))
        sssOrderAudit(paramIds).then((res) => {
          if (res.success) {
            this.$message.success('审核成功')
            this.handleOk()
          } else {
            this.$message.error(res.message || '审核失败')
          }
        }).catch((err) => {
          this.$message.error(err.message || '审核失败')
        }).finally(() => {
          this.loading = false
        })
      },

      async handleCreateWaveAndPrint() {
        if (!this.hasSelected) return
        const bad = this.selectedRows.filter(r => {
          return (
            r.orderStatus !== 6 ||
            r.batchId ||
            (r.errorMsg && String(r.errorMsg).trim()) ||
            r.isAudited === false
          )
        })
        if (bad.length) {
          this.$message.warning('只能对「未生成波次、已审核且无主表错误信息」的订单生成波次')
          return
        }
        this.loading = true
        try {
          const res = await sssBatchCreateFromOrders({
            orderIds: this.selectedRowKeys,
            priority: null
          })
          if (res.success && res.data) {
            const batchCode = res.data.batchCode
            this.$message.success(`波次已生成：${batchCode}`)
            const printRes = await getPrintData({ batchCode })
            if (printRes.success && printRes.data && printRes.data.batch) {
              this.generatePrintHtml(printRes.data)
              this.generateBarcode(batchCode)
              setTimeout(() => {
                window.print()
              }, 200)
              setTimeout(() => {
                this.selectedRowKeys = []
                this.selectedRows = []
                const printContainer = document.getElementById('printContainer')
                if (printContainer && printContainer.parentNode) {
                  printContainer.remove()
                }
                this.handleOk()
              }, 400)
            } else {
              this.$message.warning('波次已生成，但获取打印数据失败，可在波次管理页补打')
              this.handleOk()
            }
          } else {
            this.$message.error(res.message || '生成波次失败')
          }
        } catch (e) {
          this.$message.error(e.message || '生成波次失败')
        } finally {
          this.loading = false
        }
      },

      generatePrintHtml(data) {
        const printContainer = document.getElementById('printContainer') || document.createElement('div')
        printContainer.id = 'printContainer'
        printContainer.style.display = 'none'
        document.body.appendChild(printContainer)

        const orderList = data.orderList || []
        printContainer.innerHTML = `
          <div class="print-wrapper">
            <h2 style="text-align: center;">波次总拣单</h2>
            <div class="print-header">
              <p style="font-size: 20px;"><strong>波次号:</strong> ${data.batch.batchCode || '-'}</p>
              <div class="barcode-container">
                <canvas id="batchBarcode"></canvas>
              </div>
              <div class="stats">
                <p><strong>创建时间:</strong> ${data.batch.createdTime ? moment(data.batch.createdTime).format('YYYY-MM-DD HH:mm') : '-'}</p>
                <p><strong>订单总数：</strong>${data.batch.orderCount || 0}</p>
                <p><strong>商品总数量：</strong>${data.batch.total || 0}</p>
              </div>
            </div>

            <div class="print-details">
              <h3>总拣单明细：</h3>
              ${orderList.map(order => `
                <div class="location-group">
                  <p class="location-title">库位名称：${order.locationName || ''}</p>
                  <table class="product-table">
                    <thead>
                      <tr>
                        <th>商品条码</th>
                        <th>商品名称</th>
                        <th>箱规</th>
                        <th>待拣箱数</th>
                        <th>待拣件数</th>
                        <th>待检总数</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>${order.productBarcode || '-'}</td>
                        <td>${order.productName || '-'}</td>
                        <td>${order.boxSpec || '-'}</td>
                        <td>${order.pendingBoxes || 0}</td>
                        <td>${order.pendingPieces || 0}</td>
                        <td>${order.replenishedQuantity || 0}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              `).join('')}
            </div>
          </div>
        `
      },

      generateBarcode(code) {
        this.$nextTick(() => {
          const canvas = document.getElementById('batchBarcode')
          if (canvas && code) {
            JsBarcode(canvas, code, {
              format: 'CODE128',
              width: 3,
              height: 70,
              displayValue: true,
              fontSize: 14,
              fontOptions: 'bold',
              margin: 10
            })
          }
        })
      }
    }
  }
</script>

<style lang="less">
  .order-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    margin-bottom: 16px;
  }

  .order-toolbar .toolbar-btn {
    margin-left: 0;
  }

 .table-page-search-wrapper {
    margin-bottom: 16px;
  }
  
  .table-operation {
    margin-right: 8px;
  }

  /* 表格滚动容器：超出宽度时显示横向滚动条 */
  .table-container {
    overflow-x: auto; /* 关键：横向滚动 */
    margin-bottom: 16px; /* 避免与底部内容粘连 */
  }

  /* 主表样式：固定列宽+强制换行 */
  .ant-table {
    width: 100%;
    min-width: 1200px; /* 最小宽度（根据列数调整，确保列不挤压） */
    table-layout: fixed; /* 按设定宽度渲染 */

    td, th {
      white-space: normal !important; /* 允许换行 */
      word-break: break-all; /* 强制换行 */
      vertical-align: top;
      padding: 12px 8px;
    }
  }

  /* 子表样式：避免嵌套溢出 */
    .ant-table-small {
    width: 100%;
    table-layout: fixed;
    min-width: 800px; /* 子表最小宽度 */

    td, th {
      white-space: normal !important;
      word-break: break-all;
      padding: 8px 6px;
    }
  }

  @media print {
    html,
    body {
      height: auto;
      margin: 0;
    }

    @page {
      margin: 0.5cm;
      size: A4;
    }

    .x-card,
    .ant-layout,
    .table-page-search-wrapper,
    .table-container,
    .ant-card-actions,
    .ant-card-head,
    .ant-card {
      display: none !important;
    }

    #printContainer {
      display: block !important;
      width: 100%;
      padding: 0;
      margin: 0;
    }

    .print-wrapper {
      font-family: "SimSun", "Microsoft YaHei", serif;
      font-size: 15px;
      font-weight: 600;
      color: #000;
    }

    .product-table {
      width: 100%;
      border-collapse: collapse !important;
    }

    .product-table th,
    .product-table td {
      border: 2px solid #000 !important;
      padding: 8px 10px !important;
      font-weight: 600;
    }

    .location-group {
      page-break-inside: avoid !important;
      margin-bottom: 20px;
    }

    .location-title {
      font-size: 18px;
      font-weight: bold;
    }

    .print-wrapper h2 {
      text-align: center;
      font-size: 18px;
      font-weight: bold;
      margin: 10px 0 20px;
    }

    .print-header {
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 3px solid #333;
    }

    .barcode-container {
      margin: 15px 0;
      text-align: center;
    }

    .stats {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      margin-top: 15px;
    }

    .print-details h3 {
      font-size: 18px;
      font-weight: bold;
      margin: 20px 0 15px;
      text-align: center;
    }
  }
</style>