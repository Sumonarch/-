<template>
  <div>
    <!-- 打印容器 (默认隐藏) -->
    <div id="printContainer" style="display: none;"></div>

    <x-card v-if="hasPerm('sssbatch:page')">
      <div slot="content" class="table-page-search-wrapper">
        <a-form layout="inline">
          <a-row :gutter="48">
            <a-col :md="8" :sm="24">
              <a-form-item label="波次状态">
                <a-select v-model="queryParam.status" allow-clear placeholder="请选择波次状态">
                  <a-select-option v-for="item in batchStatus" :key="item.code" :value="item.code">
                    {{ item.value }}
                  </a-select-option>
                </a-select>
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次号">
                <a-input v-model="queryParam.code" allow-clear placeholder="请输入波次号" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-form-item label="波次创建时间">
                <a-range-picker v-model="dateRange" @change="onDateChange" />
              </a-form-item>
            </a-col>
            <a-col :md="8" :sm="24">
              <a-button type="primary" @click="$refs.table.refresh(true)">查询</a-button>
              <a-button style="margin-left: 8px" @click="resetQuery()">重置</a-button>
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
        <template slot="operator" v-if="hasPerm('sssbatch:import')">
          <a-button @click="handlePrintPickingList" icon="printer" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            打印总拣单
          </a-button>
          <a-button @click="handlePrintBatchQrcode" icon="printer" type="primary" style="margin-left: 10px"
            :disabled="selectedRowKeys.length === 0">
            打印条码
          </a-button>
          <a-button style="margin-left: 10px" type="danger" :disabled="selectedRowKeys.length < 1"
            v-if="hasPerm('sssbatch:delete')" @click="batchDelete">
            <a-icon type="delete" />批量删除
          </a-button>
        </template>
        <span slot="action" slot-scope="text, record">
          <a v-if="hasPerm('sssbatch:view')" @click="$refs.detailForm.show(record.id)">详情</a>
          <a-divider type="vertical" v-if="hasPerm('sssbatch:edit') & hasPerm('sssbatch:delete')" />
          <!-- <a v-if="hasPerm('sssbatch:edit')" @click="$refs.editForm.edit(record)">编辑</a>
          <a-divider type="vertical" v-if="hasPerm('sssbatch:edit') & hasPerm('sssbatch:delete')" /> -->
          <a-popconfirm v-if="hasPerm('sssbatch:delete')" placement="topRight" title="确认删除？"
            @confirm="() => singleDelete(record)">
            <a>删除</a>
          </a-popconfirm>
        </span>

        <span slot="batchStatus" slot-scope="text">
          <a-tag :color="batchStatusColor(text)">{{ batchStatusFilter(text) }}</a-tag>
        </span>
        <span slot="batchPriority" slot-scope="text">
          <a-tag :color="batchPriorityColor(text)">{{ batchPriorityFilter(text) }}</a-tag>
        </span>

      </s-table>
      <!-- <edit-form ref="editForm" @ok="handleOk" /> -->
      <detail-form ref="detailForm" />
    </a-card>
  </div>
</template>

<script>
  import { STable, XCard } from '@/components'
  import { sssBatchPage, sssBatchDelete, getPrintData } from '@/api/modular/sss/batchManage'
  import { sysDictTypeDropDown } from '@/api/modular/system/dictManage'
  import detailForm from './detailForm'
  // import editForm from './editForm'
  import moment from 'moment'; // 导入 moment
  import JsBarcode from 'jsbarcode';

  export default {
    components: {
      XCard,
      STable,
      //editForm,
      detailForm,
    },

    data() {
      return {
        batchStatus: [], // 订单状态
        batchPriority: [], // 优先级
        dateRange: [], // 时间范围
        queryParam: {},
        loading: false,

        // 主表列定义
        columns: [
          {
            title: '波次号',
            dataIndex: 'batchCode',
          },
          {
            title: '优先级',
            dataIndex: 'priority',
            scopedSlots: { customRender: 'batchPriority' }
          },
          {
            title: '波次状态',
            dataIndex: 'batchStatus',
            scopedSlots: { customRender: 'batchStatus' }
          },
          {
            title: '创建时间',
            dataIndex: 'createdTime',
          },
          {
            title: '完成时间',
            dataIndex: 'completeTime',
          },
          {
            title: '操作',
            key: 'action',
            width: 180,
            scopedSlots: { customRender: 'action' }
          }
        ],
        // 加载数据方法 必须为 Promise 对象
        loadData: parameter => {
          return sssBatchPage(Object.assign(parameter, this.queryParam)).then((res) => {
            return res.data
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
        }
      }
    },

    created() {
      this.sysDictTypeDropDown()
      //this.initDateRange()
    },

    methods: {
      //初始化日期
      initDateRange() {
        // 初始化默认日期：当前日期 00:00:00 至 23:59:59（使用 moment 对象）
        const today = moment(); // 获取当前日期的 moment 对象
        const start = today.clone().startOf('day'); // 当天 00:00:00
        const end = today.clone().endOf('day'); // 当天 23:59:59
        // 给 range-picker 绑定 moment 对象数组（核心修复）
        this.dateRange = [start, end];
        // 设置查询参数（格式化为字符串，保持与后端一致）
        this.queryParam.CreatedTime = start.format('YYYY-MM-DD HH:mm:ss');
        this.queryParam.CompletedTime = end.format('YYYY-MM-DD HH:mm:ss');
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
        sysDictTypeDropDown({ code: 'sss_batch_status' }).then((res) => {
          this.batchStatus = res.data
        })
        sysDictTypeDropDown({ code: 'sss_batch_priority' }).then((res) => {
          this.batchPriority = res.data
        })
      },
      batchStatusFilter(value) {
        const values = this.batchStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].value
        }
      },
      batchStatusColor(value) {
        const values = this.batchStatus.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].color
        }
      },
      batchPriorityFilter(value) {
        const values = this.batchPriority.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].value
        }
      },
      batchPriorityColor(value) {
        const values = this.batchPriority.filter(item => item.code == value)
        if (values.length > 0) {
          return values[0].color
        }
      },
      /**
        * 打印总拣单
        */
      handlePrintPickingList() {
        if (this.selectedRowKeys.length === 0) {
          this.$message.warning('请选择一个波次进行打印');
          return;
        }
        if (this.selectedRowKeys.length > 1) {
          this.$message.warning('一次只能打印一个波次总拣单');
          return;
        }
        this.loading = true;
        const batchCode = this.selectedRows[0].batchCode;
        // 获取打印数据
        getPrintData({ batchCode: batchCode }).then((res) => {
          if (res.success) {
            const printData = res.data;
            // 生成打印用HTML
            this.generatePrintHtml(printData);
            // 生成条形码
            this.generateBarcode(batchCode);
            setTimeout(() => {
              window.print();
              this.loading = false;
            }, 200);
            // 打印完成后，移除打印容器
            setTimeout(() => {
              this.$refs.table.clearRefreshSelected()
              const printContainer = document.getElementById('printContainer');
              if (printContainer) {
                printContainer.remove();
              }
            }, 200);
          } else {
            this.$message.error('获取打印数据失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('获取打印数据错误：' + err.message)
        }).finally(() => {
          this.loading = false;
        })
      },
      /**
      * 生成总拣单打印用HTML（移入methods内部）
      */
      generatePrintHtml(data) {
        const printContainer = document.getElementById('printContainer') || document.createElement('div');
        printContainer.id = 'printContainer';
        printContainer.style.display = 'none';
        document.body.appendChild(printContainer);

        // 构建打印内容（优化字段映射和结构）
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
              ${data.orderList.map(order => `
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
        `;
      },
      /**
       * 生成条形码
       */
      generateBarcode(code) {
        this.$nextTick(() => {
          const canvas = document.getElementById('batchBarcode');
          if (canvas && code) {
            JsBarcode(canvas, code, {
              format: 'CODE128',
              width: 3,      // 加粗
              height: 70,
              displayValue: true,
              fontSize: 14,
              fontOptions: 'bold',
              margin: 10
            });
          }
        });
      },

      /**
     * 打印波次条码（多个）
     */
    handlePrintBatchQrcode() {
      if (this.selectedRowKeys.length === 0) {
        this.$message.warning('请选择至少一个波次进行打印');
        return;
      }
      
      this.loading = true;
      
      // 直接使用选中的行数据，不需要额外请求
      setTimeout(() => {
        // 生成打印用HTML
        this.generateBarcodePrintHtml(this.selectedRows);
        // 生成条形码
        this.generateMultipleBarcodes(this.selectedRows);
        setTimeout(() => {
          window.print();
          this.loading = false;
        }, 200);
        
        // 打印完成后，移除打印容器
        setTimeout(() => {
          this.$refs.table.clearRefreshSelected()
          const printContainer = document.getElementById('printContainer');
          if (printContainer) {
            printContainer.remove();
          }
        }, 200);
      }, 0);
    },

    /**
     * 生成波次条码打印用HTML
     */
    generateBarcodePrintHtml(rows) {
      const printContainer = document.getElementById('printContainer') || document.createElement('div');
      printContainer.id = 'printContainer';
      printContainer.style.display = 'none';
      document.body.appendChild(printContainer);

      // 构建多个波次条码的打印内容

      
      printContainer.innerHTML =  `
        <div class="print-wrapper">
            <h2 style="text-align: center;">波次条码</h2>
            ${rows.map((row, index) => `
              <div class="print-header">
                <p style="font-size: 20px;"><strong>波次号:</strong> ${row.batchCode || '-'}</p>
                <div class="barcode-container">
                  <canvas id="batchBarcode-${index}"></canvas>
                </div>
                <div class="stats">
                  <p><strong>创建时间:</strong> ${row.createdTime ? moment(row.createdTime).format('YYYY-MM-DD HH:mm') : '-'}</p>
                  <p><strong>订单总数：</strong>${row.orderCount || 0}</p>
                  <p><strong>商品总数量：</strong>${row.total || 0}</p>
                </div>
              </div>
            `).join('')}
          </div>
        `;
    },

    /**
     * 生成多个条形码
     */
    generateMultipleBarcodes(rows) {
      this.$nextTick(() => {
        rows.forEach((row, index) => {
          const canvas = document.getElementById(`batchBarcode-${index}`);
          if (canvas && row.batchCode) {
            JsBarcode(canvas, row.batchCode, {
              format: 'CODE128',
              width: 3,
              height: 80,
              displayValue: true,
              fontSize: 16,
              fontOptions: 'bold',
              margin: 15
            });
          }
        });
      });
    },

      /**
       * 单个删除
       */
      singleDelete(record) {
        // 检查波次状态
        if (record.batchStatus !== 5) {
          this.$message.warning('只能删除未开始状态的波次！');
          return;
        }

        const param = [{ 'id': record.id }]
        this.sssBatchDelete(param)
      },

      /**
       * 批量删除
       */
      batchDelete() {
        // 检查所有选中的订单状态是否都为5（未开始）
        const canDelete = this.selectedRows.every(record => record.batchStatus === 5);
        if (!canDelete) {
          this.$message.warning('只能删除未开始状态的订单！');
          return;
        }

        const paramIds = this.selectedRowKeys.map((d) => ({ 'id': d }))
        this.sssBatchDelete(paramIds)
      },

      /**
       * 删除
       */
      sssBatchDelete(param) {
        this.loading = true
        sssBatchDelete(param).then((res) => {
          if (res.success) {
            this.$message.success('删除成功')
            this.$refs.table.clearRefreshSelected()
          } else {
            this.$message.error('删除失败：' + res.message)
          }
        }).catch((err) => {
          this.$message.error('删除错误：' + err.message)
        }).finally(() => {
          this.loading = false
        })
      },

      handleOk() {
        this.$refs.table.refresh()
      },
      resetQuery() {
        this.queryParam = {}
        this.dateRange = []
        //this.initDateRange()
        this.$refs.table.refresh()
      },
      onSelectChange(selectedRowKeys, selectedRows) {
        this.selectedRowKeys = selectedRowKeys
        this.selectedRows = selectedRows
      }
    }

  }
</script>

<style lang="less">
  .table-page-search-wrapper {
    margin-bottom: 16px;
  }

  .table-operation {
    margin-right: 8px;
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

      /* 底部页码样式 */
      @bottom-center {
        content: "第 " counter(page) " 页，共 " counter(pages) " 页";
        font-family: "SimSun", "Microsoft YaHei", serif;
        font-size: 14px;
        color: #333;
      }
    }

    .ant-layout,
    .table-page-search-wrapper,
    .s-table,
    .ant-card-actions,
    .ant-card-head,
    .ant-card-body> :not(#printContainer) {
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
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
    }

    /* 标题样式（对应HTML中的h2） */
    .print-wrapper h2 {
      text-align: center;
      font-size: 18px;
      font-weight: bold;
      margin: 10px 0 20px;
    }

    /* 头部区域样式 */
    .print-header {
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 3px solid #333;
      /* 加粗顶部边框 */
    }

    .print-header p {
      font-size: 16px;
      margin: 5px 0;
    }

    /* 条形码容器样式 */
    .barcode-container {
      margin: 15px 0;
      text-align: center;
      /* 条形码居中 */
    }

    /* 统计信息样式 */
    .stats {
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      margin-top: 15px;
    }

    .stats p {
      font-size: 18px;
      margin: 0 10px 5px 0;
    }

    /* 明细标题样式（对应HTML中的h3） */
    .print-details h3 {
      font-size: 18px;
      font-weight: bold;
      margin: 20px 0 15px;
      text-align: center;
      padding-bottom: 5px;
    }

  }
</style>