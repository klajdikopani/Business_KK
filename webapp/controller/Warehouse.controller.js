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

    return BaseController.extend("zbusiness2kk.controller.Warehouse", {
        formatter: formatter,

        onInit: function () {
            var oViewModel = new JSONModel({
                businessID: null,
                businessName: "",
                mapExpanded: false
            });
            this.setModel(oViewModel, "view");

            var oRouter = this.getRouter();
            oRouter.getRoute("warehouse").attachPatternMatched(this._onObjectMatched, this);
            
            this._map = null;
            this._markers = [];
        },

        onAfterRendering: function() {
            if (!window.L) {
                this._loadLeafletLibrary();
            }
        },

        _loadLeafletLibrary: function() {
            var oCssLink = document.createElement("link");
            oCssLink.rel = "stylesheet";
            oCssLink.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
            document.head.appendChild(oCssLink);

            var oScript = document.createElement("script");
            oScript.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
            oScript.onload = function() {
                console.log("Leaflet library loaded successfully");
            };
            document.head.appendChild(oScript);
        },

        _onObjectMatched: function (oEvent) {
            var sBusinessID = oEvent.getParameter("arguments").businessID;
            var oViewModel = this.getModel("view");
            oViewModel.setProperty("/businessID", sBusinessID);

            this._loadBusinessDetails(sBusinessID);
            
            this._filterWarehouseData(sBusinessID);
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

        _filterWarehouseData: function (sBusinessID) {
            var oTable = this.byId("warehouseTable");
            var oBinding = oTable.getBinding("items");

            if (oBinding) {
                var aFilters = [
                    new Filter("BusinessId", FilterOperator.EQ, sBusinessID),
                    new Filter("IsActiveEntity", FilterOperator.EQ, true)
                ];
                oBinding.filter(aFilters);
            }
        },

        // onShowMap: function () {
        //     var oViewModel = this.getModel("view");
        //     var bExpanded = oViewModel.getProperty("/mapExpanded");
        //     oViewModel.setProperty("/mapExpanded", !bExpanded);

        //     if (!bExpanded) {
        //         // Wait for DOM to render
        //         setTimeout(function() {
        //             this._initializeMap();
        //         }.bind(this), 300);
        //     }
        // },
        onShowMap: function () {
    var that = this;
    
    if (!this._mapDialog) {
        this._mapDialog = new sap.m.Dialog({
            title: "Warehouse Locations Map",
            contentWidth: "90%",
            contentHeight: "700px",
            resizable: true,
            draggable: true,
            content: [
                new sap.ui.core.HTML({
                    content: this._generateMapHTML()
                })
            ],
            buttons: [
                new sap.m.Button({
                    text: "Close",
                    press: function() {
                        that._mapDialog.close();
                    }
                })
            ]
        });
        this.getView().addDependent(this._mapDialog);
    }
    
    this._mapDialog.open();
},

_generateMapHTML: function() {
    var oModel = this.getView().getModel();
    var sBusinessID = this.getModel("view").getProperty("/businessID");
    
    return '<iframe width="100%" height="650px" frameborder="0" scrolling="no" marginheight="0" marginwidth="0" ' +
           'src="https://www.openstreetmap.org/export/embed.html?bbox=-10.0,35.0,30.0,50.0&layer=mapnik&marker=42.0,15.0" ' +
           'style="border: 1px solid black"></iframe>';
},

        _initializeMap: function () {
            if (!window.L) {
                MessageToast.show("Map library is loading, please try again in a moment");
                return;
            }

            var oMapDiv = document.getElementById("warehouseMap");
            if (!oMapDiv) {
                console.error("Map div not found");
                return;
            }

            if (this._map) {
                this._map.remove();
            }

            this._map = window.L.map('warehouseMap').setView([42.0, 15.0], 5);

            window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors',
                maxZoom: 19
            }).addTo(this._map);

            this._addWarehouseMarkers();

            if (this._markers.length > 0) {
                var group = new window.L.featureGroup(this._markers);
                this._map.fitBounds(group.getBounds().pad(0.1));
            }
        },

        _addWarehouseMarkers: function () {
            var oModel = this.getView().getModel();
            var sBusinessID = this.getModel("view").getProperty("/businessID");
            var that = this;

            oModel.read("/WarehouseKK", {
                filters: [
                    new Filter("BusinessId", FilterOperator.EQ, sBusinessID),
                    new Filter("IsActiveEntity", FilterOperator.EQ, true)
                ],
                success: function (oData) {
                    var aWarehouses = oData.results || [];
                    that._markers = [];

                    aWarehouses.forEach(function(oWarehouse) {
                        if (oWarehouse.Latitude && oWarehouse.Longitude) {
                            var marker = window.L.marker([
                                parseFloat(oWarehouse.Latitude),
                                parseFloat(oWarehouse.Longitude)
                            ]).addTo(that._map);

                            var sPopupContent = 
                                "<div style='font-family: Arial, sans-serif;'>" +
                                "<h3 style='margin: 0 0 10px 0; color: #0854a0;'>" + oWarehouse.WarehouseName + "</h3>" +
                                "<p style='margin: 5px 0;'><strong>Type:</strong> " + (oWarehouse.WarehouseType || 'N/A') + "</p>" +
                                "<p style='margin: 5px 0;'><strong>Location:</strong> " + (oWarehouse.City || 'N/A') + ", " + (oWarehouse.Country || 'N/A') + "</p>" +
                                "<p style='margin: 5px 0;'><strong>Capacity:</strong> " + (oWarehouse.CapacityM3 ? oWarehouse.CapacityM3.toLocaleString() : 'N/A') + " m³</p>" +
                                "<p style='margin: 5px 0;'><strong>Status:</strong> " + (oWarehouse.WarehouseStatus || 'N/A') + "</p>" +
                                "<p style='margin: 5px 0;'><strong>Utilization:</strong> " + (oWarehouse.UtilizationPercent || 0) + "%</p>" +
                                "</div>";

                            marker.bindPopup(sPopupContent);
                            that._markers.push(marker);
                        }
                    });

                    if (that._markers.length === 0) {
                        MessageToast.show("No warehouses with coordinates found");
                    }
                },
                error: function (oError) {
                    console.error("Failed to load warehouse data for map:", oError);
                    MessageBox.error("Failed to load warehouse data for map");
                }
            });
        },

        onShowSingleWarehouse: function (oEvent) {
            var oItem = oEvent.getSource().getParent().getParent();
            var oContext = oItem.getBindingContext();
            var nLat = parseFloat(oContext.getProperty("Latitude"));
            var nLng = parseFloat(oContext.getProperty("Longitude"));
            var sName = oContext.getProperty("WarehouseName");

            if (!nLat || !nLng) {
                MessageToast.show("This warehouse has no coordinates");
                return;
            }

            var oViewModel = this.getModel("view");
            if (!oViewModel.getProperty("/mapExpanded")) {
                oViewModel.setProperty("/mapExpanded", true);
                setTimeout(function() {
                    this._initializeMap();
                    setTimeout(function() {
                        this._flyToWarehouse(nLat, nLng, sName);
                    }.bind(this), 500);
                }.bind(this), 300);
            } else {
                this._flyToWarehouse(nLat, nLng, sName);
            }
        },

        _flyToWarehouse: function (nLat, nLng, sName) {
            if (this._map) {
                this._map.flyTo([nLat, nLng], 12, {
                    duration: 1.5
                });

                this._markers.forEach(function(marker) {
                    var markerLatLng = marker.getLatLng();
                    if (Math.abs(markerLatLng.lat - nLat) < 0.0001 && Math.abs(markerLatLng.lng - nLng) < 0.0001) {
                        marker.openPopup();
                    }
                });

                MessageToast.show("Showing " + sName + " on map");
            }
        },

        onWarehousePress: function (oEvent) {
            var oItem = oEvent.getSource();
            var oContext = oItem.getBindingContext();
            var sWarehouseName = oContext.getProperty("WarehouseName");
            
            MessageToast.show("Selected: " + sWarehouseName);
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
            
            var oTable = this.byId("warehouseTable");
            if (oTable && oTable.getBinding("items")) {
                oTable.getBinding("items").refresh();
            }
            
            MessageToast.show("Data refreshed");
            
            if (this._map && oViewModel.getProperty("/mapExpanded")) {
                this._addWarehouseMarkers();
            }
        },

        onAddWarehouse: function () {
            var oViewModel = this.getModel("view");
            var sBusinessID = oViewModel.getProperty("/businessID");
            var oModel = this.getView().getModel();
            var that = this;

            var sWarehouseId = "WH" + Date.now();

            var oNewWarehouse = {
                WarehouseId: sWarehouseId,
                BusinessId: sBusinessID,
                WarehouseName: "New Warehouse",
                WarehouseType: "Distribution",
                City: "Unknown",
                Country: "Unknown",
                CapacityM3: 0,
                WarehouseStatus: "Planning",
                UtilizationPercent: 0,
                Latitude: null,
                Longitude: null,
                IsActiveEntity: true
            };

            oModel.create("/WarehouseKK", oNewWarehouse, {
                success: function () {
                    MessageToast.show("Warehouse created successfully");
                    var oTable = that.byId("warehouseTable");
                    if (oTable && oTable.getBinding("items")) {
                        oTable.getBinding("items").refresh();
                    }
                },
                error: function (oError) {
                    console.error("Failed to create warehouse:", oError);
                    MessageBox.error("Failed to create warehouse. You may need to use draft mode or edit the business first.");
                }
            });
        },

        onExit: function() {
            if (this._map) {
                this._map.remove();
                this._map = null;
            }
        }
    });
});