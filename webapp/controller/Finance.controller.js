sap.ui.define([
    "zbusiness2kk/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "zbusiness2kk/model/formatter"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageToast, MessageBox, formatter) {
    "use strict";

    return BaseController.extend("zbusiness2kk.controller.Finance", {
        formatter: formatter,

        onInit: function () {
            var oViewModel = new JSONModel({
                businessID: null,
                businessName: "",
                totalRevenue: 0,
                totalProfit: 0,
                avgProfitMargin: 0
            });
            this.setModel(oViewModel, "view");

            var oRouter = this.getRouter();
            oRouter.getRoute("finance").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
            var sBusinessID = oEvent.getParameter("arguments").businessID;
            var oViewModel = this.getModel("view");
            oViewModel.setProperty("/businessID", sBusinessID);

            this._loadBusinessDetails(sBusinessID);
            
            this._filterFinanceData(sBusinessID);
            
            this._calculateKPIs(sBusinessID);
        },

        _loadBusinessDetails: function (sBusinessID) {
            var oModel = this.getView().getModel();
            var that = this;

            oModel.read("/BusinessKK(BusinessID='" + sBusinessID + "',IsActiveEntity=true)", {
                success: function (oData) {
                    var oViewModel = that.getModel("view");
                    oViewModel.setProperty("/businessName", oData.Name || sBusinessID);
                },
                error: function (oError) {
                    console.error("Failed to load business details:", oError);
                    MessageBox.error("Failed to load business details");
                }
            });
        },

        _filterFinanceData: function (sBusinessID) {
            var oTable = this.byId("financeTable");
            var oBinding = oTable.getBinding("items");

            if (oBinding) {
                var aFilters = [
                    new Filter("BusinessId", FilterOperator.EQ, sBusinessID),
                    new Filter("IsActiveEntity", FilterOperator.EQ, true)
                ];
                oBinding.filter(aFilters);
            }
        },

        _calculateKPIs: function (sBusinessID) {
            var oModel = this.getView().getModel();
            var that = this;

            oModel.read("/FinanceKK", {
                filters: [
                    new Filter("BusinessId", FilterOperator.EQ, sBusinessID),
                    new Filter("IsActiveEntity", FilterOperator.EQ, true)
                ],
                success: function (oData) {
                    var aFinance = oData.results || [];
                    
                    if (aFinance.length === 0) {
                        console.log("No finance records found for BusinessID:", sBusinessID);
                    }
                    
                    var nTotalRevenue = 0;
                    var nTotalProfit = 0;

                    aFinance.forEach(function(oRecord) {
                        var revenue = parseFloat(oRecord.Revenue || 0);
                        var profit = parseFloat(oRecord.Profit || 0);
                        
                        nTotalRevenue += revenue;
                        nTotalProfit += profit;
                    });

                    var nAvgMargin = nTotalRevenue > 0 ? (nTotalProfit / nTotalRevenue * 100).toFixed(2) : 0;

                    var oViewModel = that.getModel("view");
                    oViewModel.setProperty("/totalRevenue", (nTotalRevenue / 1000000).toFixed(2));
                    oViewModel.setProperty("/totalProfit", (nTotalProfit / 1000000).toFixed(2));
                    oViewModel.setProperty("/avgProfitMargin", nAvgMargin);
                },
                error: function (oError) {
                    console.error("Failed to calculate KPIs:", oError);
                    MessageBox.error("Failed to calculate KPIs");
                }
            });
        },

        onBackToBusiness: function () {
            var oViewModel = this.getModel("view");
            var sBusinessID = oViewModel.getProperty("/businessID");

            this.getRouter().navTo("businessDetail", {
                businessID: sBusinessID
            });
        },

        onRefresh: function () {
            var oViewModel = this.getModel("view");
            var sBusinessID = oViewModel.getProperty("/businessID");
            
            var oTable = this.byId("financeTable");
            if (oTable && oTable.getBinding("items")) {
                oTable.getBinding("items").refresh();
            }
            
            this._calculateKPIs(sBusinessID);
            
            MessageToast.show("Data refreshed");
        },

        
        
    });
});