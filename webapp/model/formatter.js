sap.ui.define([], function () {
    "use strict";

    return {
        /**
         * Formats the employee count with thousand separators
         */
        formatEmployeeCount: function (iCount) {
            if (!iCount && iCount !== 0) {
                return "0";
            }
            return iCount.toLocaleString();
        },

        /**
         * Formats the active status to display text
         */
        formatActiveStatus: function (bIsActive) {
            return bIsActive ? "Active" : "Inactive";
        },

        /**
         * Formats the active status to ObjectStatus state
         */
        formatActiveState: function (bIsActive) {
            return bIsActive ? "Success" : "Error";
        },

        /**
         * Format warehouse capacity with m³
         */
        formatCapacity: function (nCapacity) {
            if (!nCapacity) {
                return "0 m³";
            }
            return nCapacity.toLocaleString() + " m³";
        },

        /**
         * Format warehouse status to color state
         */
        formatWarehouseStatus: function (sStatus) {
            switch (sStatus) {
                case "HIGH CAPACITY":
                    return "Success";
                case "MEDIUM CAPACITY":
                    return "Warning";
                case "LOW CAPACITY":
                    return "Error";
                case "INACTIVE":
                    return "None";
                default:
                    return "None";
            }
        },

        /**
         * Calculate profit margin percentage
         */
        calculateProfitMargin: function (nRevenue, nProfit) {
            if (!nRevenue || nRevenue === 0) {
                return "0%";
            }
            var nMargin = (nProfit / nRevenue) * 100;
            return nMargin.toFixed(2) + "%";
        },

        /**
         * Format profit margin state (color)
         */
        formatProfitMarginState: function (nRevenue, nProfit) {
            if (!nRevenue || nRevenue === 0) {
                return "None";
            }
            var nMargin = (nProfit / nRevenue) * 100;
            if (nMargin >= 30) return "Success";
            if (nMargin >= 15) return "Warning";
            return "Error";
        }
    };
});