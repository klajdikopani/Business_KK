sap.ui.define([
    "zbusiness2kk/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageBox",
    "sap/m/MessageToast",
    "zbusiness2kk/model/formatter"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageBox, MessageToast, formatter) {
    "use strict";

    return BaseController.extend("zbusiness2kk.controller.main", {
        formatter: formatter,

        onInit: function () {
            var oViewModel = new JSONModel({
                totalBusinesses: 0,
                activeBusinesses: 0,
                totalEmployees: 0,
                selectedBusinessID: null
            });
            this.getView().setModel(oViewModel, "view");
            this._loadData();
        },

        _loadData: function () {
            var oModel = this.getView().getModel();
            
            if (!oModel) {
                var that = this;
                setTimeout(function() {
                    that._loadData();
                }, 500);
                return;
            }
            
            var oViewModel = this.getView().getModel("view");
            var that = this;

            this.getView().setBusy(true);

            oModel.read("/BusinessKK", {
                success: function (oData) {
                    that.getView().setBusy(false);
                    
                    var aBusinesses = oData.results || [];
                    var iTotalBusinesses = aBusinesses.length;
                    var iActiveBusinesses = aBusinesses.filter(function (oBusiness) {
                        return oBusiness.IsActive === true;
                    }).length;
                    var iTotalEmployees = aBusinesses.reduce(function (sum, oBusiness) {
                        return sum + (oBusiness.EmployeeCount || 0);
                    }, 0);

                    oViewModel.setProperty("/totalBusinesses", iTotalBusinesses);
                    oViewModel.setProperty("/activeBusinesses", iActiveBusinesses);
                    oViewModel.setProperty("/totalEmployees", iTotalEmployees);

                    MessageToast.show("Data loaded successfully");
                },
                error: function (oError) {
                    that.getView().setBusy(false);
                    MessageBox.error("Failed to load business data");
                }
            });
        },

        onRefresh: function () {
            this._loadData();
            var oTable = this.byId("businessTable");
            if (oTable && oTable.getBinding("items")) {
                oTable.getBinding("items").refresh();
            }
            MessageToast.show("Data refreshed");
        },

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("query") || oEvent.getParameter("newValue");
            var oTable = this.byId("businessTable");
            var oBinding = oTable.getBinding("items");

            var aFilters = [];
            if (sQuery && sQuery.length > 0) {
                aFilters.push(new Filter({
                    filters: [
                        new Filter("Name", FilterOperator.Contains, sQuery),
                        new Filter("BrandCode", FilterOperator.Contains, sQuery),
                        new Filter("BusinessType", FilterOperator.Contains, sQuery)
                    ],
                    and: false
                }));
            }

            oBinding.filter(aFilters);
        },

        onFilterStatus: function (oEvent) {
            var sSelectedKey = oEvent.getParameter("selectedItem").getKey();
            var oTable = this.byId("businessTable");
            var oBinding = oTable.getBinding("items");

            var aFilters = [];

            if (sSelectedKey === "Active") {
                aFilters.push(new Filter("IsActive", FilterOperator.EQ, true));
            } else if (sSelectedKey === "Inactive") {
                aFilters.push(new Filter("IsActive", FilterOperator.EQ, false));
            }

            oBinding.filter(aFilters);
        },

        onSelectionChange: function (oEvent) {
            var oSelectedItem = oEvent.getParameter("listItem");
            var oContext = oSelectedItem.getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");

            var oViewModel = this.getView().getModel("view");
            oViewModel.setProperty("/selectedBusinessID", sBusinessID);
        },

        // Navigate to Business Detail
        onBusinessPress: function (oEvent) {
    var oContext = oEvent.getSource().getBindingContext();

    var sBusinessID = oContext.getProperty("BusinessID");

    this.getRouter().navTo("businessDetail", {
        businessID: sBusinessID,
    });
},

        // Navigate to Edit 
        onEditBusiness: function (oEvent) {
            var oButton = oEvent.getSource();
            var oContext = oButton.getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");

            this.getRouter().navTo("businessDetail", {
                businessID: sBusinessID
            });
        },

        // Navigate to Finance
        onNavigateToFinance: function (oEvent) {
            var oButton = oEvent.getSource();
            var oContext = oButton.getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");

            this.getRouter().navTo("finance", {
                businessID: sBusinessID
            });
        },

        // Navigate to Warehouse
        onNavigateToWarehouse: function (oEvent) {
            var oButton = oEvent.getSource();
            var oContext = oButton.getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");

            this.getRouter().navTo("warehouse", {
                businessID: sBusinessID
            });
        },

        onCreateBusiness: function () {
            MessageBox.information("Create Business functionality - to be implemented");
        },

        onDelete: function () {
            var oViewModel = this.getView().getModel("view");
            var sBusinessID = oViewModel.getProperty("/selectedBusinessID");

            if (!sBusinessID) {
                MessageBox.error("Please select a business to delete");
                return;
            }

            var that = this;
            MessageBox.confirm("Are you sure you want to delete business: " + sBusinessID + "?", {
                onClose: function (oAction) {
                    if (oAction === MessageBox.Action.OK) {
                        that._deleteBusiness(sBusinessID);
                    }
                }
            });
        },

        _deleteBusiness: function (sBusinessID) {
            var oModel = this.getView().getModel();
            var that = this;

            this.getView().setBusy(true);

            oModel.remove("/BusinessKK(BusinessID='" + sBusinessID + "',IsActiveEntity=true)", {
                success: function () {
                    that.getView().setBusy(false);
                    MessageToast.show("Business deleted successfully");
                    that._loadData();
                    that.getView().getModel("view").setProperty("/selectedBusinessID", null);
                },
                error: function (oError) {
                    that.getView().setBusy(false);
                    MessageBox.error("Failed to delete business");
                }
            });
        },
                // ========== CREATE OPERATION ==========

        onAddBusiness: function () {
            if (!this.oDialog) {
                this.oDialog = sap.ui.xmlfragment(
                    "zbusiness2kk.view.fragments.CreateBusinessDialog",
                    this
                );
                this.getView().addDependent(this.oDialog);
            }
            
            sap.ui.getCore().byId("businessIDInput").setValue("");
            sap.ui.getCore().byId("nameInput").setValue("");
            sap.ui.getCore().byId("typeInput").setValue("");
            sap.ui.getCore().byId("cityInput").setValue("");
            sap.ui.getCore().byId("countryInput").setValue("");
            
            this.oDialog.open();
        },

        onCancelDialog: function () {
            this.oDialog.close();
        },

        onSubmitDialog: function () {
    var sBusinessID = sap.ui.getCore().byId("businessIDInput").getValue();
    var sName = sap.ui.getCore().byId("nameInput").getValue();
    var sType = sap.ui.getCore().byId("typeInput").getValue();
    var sCity = sap.ui.getCore().byId("cityInput").getValue();
    var sCountry = sap.ui.getCore().byId("countryInput").getValue();

    if (!sBusinessID || sBusinessID.trim() === "") {
        MessageBox.error("Business ID cannot be empty");
        return;
    }

    if (!sName || sName.trim() === "") {
        MessageBox.error("Name cannot be empty");
        return;
    }

    this.oDialog.setBusy(true);

    this._callAction(
        sBusinessID.trim(),
        sName.trim(),
        sType.trim(),
        sCity.trim(),
        sCountry.trim()
    );
},

        _callAction: function (sId, sName, sType, sCity, sCountry) {
    var oModel = this.getView().getModel();
    var that = this;

    oModel.callFunction("/createNewBusiness", {
        method: "POST",
        urlParameters: {
            BusinessID: sId,
            Name: sName,
            BusinessType: sType,
            HeadquartersCity: sCity,
            HeadquartersCountry: sCountry
        },
        success: function (oData) {
            that.oDialog.setBusy(false);
            that.oDialog.close();
            MessageToast.show("Business created successfully!");
            
            oModel.refresh(true);
            
            var oTable = that.byId("businessTable");
            if (oTable && oTable.getBinding("items")) {
                oTable.getBinding("items").refresh(true);
            }
            
            that._loadData();
        },
        error: function (oError) {
            that.oDialog.setBusy(false);
            console.error("Error:", oError);
            
            var sMsg = "Failed to create business";
            try {
                var oResponse = JSON.parse(oError.responseText);
                if (oResponse && oResponse.error && oResponse.error.message) {
                    sMsg = oResponse.error.message.value || oResponse.error.message;
                }
            } catch (e) {
            }
            
            MessageBox.error(sMsg);
        }
    });
},

        onExport: function () {
    var oTable = this.byId("businessTable");
    var oBinding = oTable.getBinding("items");
    
    if (!oBinding) {
        MessageBox.error("No data to export");
        return;
    }

    // Get filtered contexts (only visible rows)
    var aContexts = oBinding.getContexts();
    
    if (!aContexts || aContexts.length === 0) {
        MessageBox.error("No data matches your filter criteria");
        return;
    }

    // Build CSV data from filtered contexts
    var aCsvData = [];
    
    // CSV Header
    aCsvData.push([
        "Business ID",
        "Name",
        "Brand Code",
        "Business Type",
        "Segment",
        "City",
        "Country",
        "Employees",
        "Status"
    ].join(","));

    aContexts.forEach(function(oContext) {
        var oData = oContext.getObject();
        aCsvData.push([
            oData.BusinessID || "",
            '"' + (oData.Name || "").replace(/"/g, '""') + '"',  // Escape quotes
            oData.BrandCode || "",
            oData.BusinessType || "",
            oData.Segment || "",
            oData.HeadquartersCity || "",
            oData.HeadquartersCountry || "",
            oData.EmployeeCount || 0,
            oData.IsActive ? "Active" : "Inactive"
        ].join(","));
    });

    var sCsvContent = aCsvData.join("\n");

    var oBlob = new Blob([sCsvContent], { type: "text/csv;charset=utf-8;" });
    var sFileName = "businesses_export_" + new Date().toISOString().slice(0,10) + ".csv";

    if (navigator.msSaveBlob) {
        navigator.msSaveBlob(oBlob, sFileName);
    } else {
        var oLink = document.createElement("a");
        if (oLink.download !== undefined) {
            var sUrl = URL.createObjectURL(oBlob);
            oLink.setAttribute("href", sUrl);
            oLink.setAttribute("download", sFileName);
            oLink.style.visibility = "hidden";
            document.body.appendChild(oLink);
            oLink.click();
            document.body.removeChild(oLink);
        }
    }

    MessageToast.show(aContexts.length + " business(es) exported successfully!");
}
    });
});