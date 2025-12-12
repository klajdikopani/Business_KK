sap.ui.define([
    "zbusiness2kk/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "zbusiness2kk/model/formatter"
], function (BaseController, JSONModel, formatter) {
    "use strict";

    return BaseController.extend("zbusiness2kk.controller.BusinessDetail", {
        formatter: formatter,

        onInit: function () {
            var oRouter = this.getRouter();
            oRouter.getRoute("businessDetail").attachPatternMatched(this._onObjectMatched, this);
        },

        _onObjectMatched: function (oEvent) {
    var sBusinessID = oEvent.getParameter("arguments").businessID;

    this.getView().bindElement({
        path: `/BusinessKK(BusinessID='${sBusinessID}',IsActiveEntity=true)`
    });
},

onEdit: function () {
    if (!this.oEditDialog) {
        this.oEditDialog = sap.ui.xmlfragment(
            "editDialogFragment",
            "zbusiness2kk.view.fragments.EditBusinessDialog",
            this
        );
        this.getView().addDependent(this.oEditDialog);
    }

    var oContext = this.getView().getBindingContext();
    this.oEditDialog.bindElement({
        path: oContext.getPath()
    });

    this.oEditDialog.open();
},

onCancelEdit: function () {
    this.oEditDialog.close();
},

onSaveEdit: function () {
    var oContext = this.getView().getBindingContext();
    var oModel = this.getView().getModel();
    var that = this;

    var sName = sap.ui.getCore().byId("editDialogFragment--editInputName").getValue();
    var sBrandCode = sap.ui.getCore().byId("editDialogFragment--editInputBrandCode").getValue();
    var sBusinessType = sap.ui.getCore().byId("editDialogFragment--editSelectBusinessType").getSelectedKey();
    var sSegment = sap.ui.getCore().byId("editDialogFragment--editSelectSegment").getSelectedKey();
    var sCity = sap.ui.getCore().byId("editDialogFragment--editInputCity").getValue();
    var sCountry = sap.ui.getCore().byId("editDialogFragment--editInputCountry").getValue();
    var bIsActive = sap.ui.getCore().byId("editDialogFragment--editSwitchActive").getState();

    if (!sName || sName.trim() === "") {
        MessageBox.error("Business Name cannot be empty!");
        return;
    }

    this.oEditDialog.setBusy(true);

    var oUpdateData = {
        Name: sName,
        BrandCode: sBrandCode,
        BusinessType: sBusinessType,
        Segment: sSegment,
        HeadquartersCity: sCity,
        HeadquartersCountry: sCountry,
        IsActive: bIsActive
    };

    oModel.update(oContext.getPath(), oUpdateData, {
        success: function () {
            that.oEditDialog.setBusy(false);
            that.oEditDialog.close();
            
            MessageToast.show("Business updated successfully!");
            
            oModel.refresh(true);
        },
        error: function (oError) {
            that.oEditDialog.setBusy(false);
            
            console.error("Update failed:", oError);
            
            var sErrorMsg = "Failed to update business. ";
            try {
                var oResponse = JSON.parse(oError.responseText);
                if (oResponse.error && oResponse.error.message) {
                    sErrorMsg += oResponse.error.message.value || oResponse.error.message;
                }
            } catch (e) {
                sErrorMsg += "Please try again.";
            }
            
            MessageBox.error(sErrorMsg);
        }
 });
},    

        onNavigateToFinance: function () {
            var oContext = this.getView().getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");
            
            this.getRouter().navTo("finance", {
                businessID: sBusinessID
            });
        },

        onNavigateToWarehouse: function () {
            var oContext = this.getView().getBindingContext();
            var sBusinessID = oContext.getProperty("BusinessID");
            
            this.getRouter().navTo("warehouse", {
                businessID: sBusinessID
            });
        }
    });
});